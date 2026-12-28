import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isStaffRole } from '@/lib/rbac';
import { withTimeout } from '@/lib/async';
import AdminCoverageClient from '@/components/AdminCoverageClient';

export const dynamic = 'force-dynamic';

function normalizeKey(value) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export default async function AdminCoveragePage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) redirect('/login?next=/admin/coverage');
  if (!isStaffRole(role)) redirect('/dashboard');

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [examsSettled, questionsSettled] = await Promise.allSettled([
    withTimeout(
      db
        .from('exams')
        .select('id, name, slug, syllabus_json, is_active')
        .order('name', { ascending: true }),
      8000,
      { data: null, error: { message: 'timeout' } }
    ),
    withTimeout(
      db
        .from('questions')
        .select(
          'id, test_id, section_name, subject, chapter_name, topic, status, mock_tests(exam_id)'
        )
        .limit(2000),
      10000,
      { data: null, error: { message: 'timeout' } }
    ),
  ]);

  let exams =
    examsSettled.status === 'fulfilled' && !examsSettled.value?.error
      ? examsSettled.value?.data ?? []
      : [];

  if (examsSettled.status === 'fulfilled' && examsSettled.value?.error) {
    const basicExams = await db
      .from('exams')
      .select('id, name, slug, is_active')
      .order('name', { ascending: true });
    exams = basicExams.data ?? [];
  }

  let questions =
    questionsSettled.status === 'fulfilled' && !questionsSettled.value?.error
      ? questionsSettled.value?.data ?? []
      : [];

  if (questionsSettled.status === 'fulfilled' && questionsSettled.value?.error) {
    const basicQs = await db
      .from('questions')
      .select('id, test_id, section_name, chapter_name, mock_tests(exam_id)')
      .limit(2000);
    questions = basicQs.data ?? [];
  }

  const examIdsByQuestion = new Map();
  const questionIds = questions.map((q) => q.id).filter(Boolean);
  for (let i = 0; i < questionIds.length; i += 200) {
    const chunk = questionIds.slice(i, i + 200);
    const { data: mapRows } = await withTimeout(
      db
        .from('question_exam_map')
        .select('question_id, exam_id')
        .in('question_id', chunk),
      6000,
      { data: [] }
    );
    (mapRows ?? []).forEach((m) => {
      if (!m?.question_id || !m?.exam_id) return;
      if (!examIdsByQuestion.has(m.question_id)) {
        examIdsByQuestion.set(m.question_id, new Set());
      }
      examIdsByQuestion.get(m.question_id).add(m.exam_id);
    });
  }
  questions.forEach((q) => {
    const legacyExamId = q.mock_tests?.exam_id;
    if (legacyExamId) {
      if (!examIdsByQuestion.has(q.id)) {
        examIdsByQuestion.set(q.id, new Set());
      }
      examIdsByQuestion.get(q.id).add(legacyExamId);
    }
  });
  const lookup = { examIdsByQuestion };

  const examById = new Map(exams.map((e) => [e.id, e]));
  const coverageMap = new Map();

  const ensureRow = (examId, subjectLabel, topicLabel, extra = {}) => {
    const exam = examById.get(examId);
    if (!exam) return null;

    const cleanSubj = String(subjectLabel || 'General').trim() || 'General';
    const cleanTopic =
      String(topicLabel || 'General / Unassigned').trim() ||
      'General / Unassigned';

    const key = `${examId}::${normalizeKey(cleanSubj)}::${normalizeKey(cleanTopic)}`;
    if (!coverageMap.has(key)) {
      coverageMap.set(key, {
        key,
        examId,
        examName: exam.name,
        examSlug: exam.slug,
        subject: cleanSubj,
        topic: cleanTopic,
        stage: extra.stage || '',
        inSyllabus: Boolean(extra.inSyllabus),
        customTarget:
          Number.isFinite(Number(extra.customTarget)) &&
          Number(extra.customTarget) > 0
            ? Number(extra.customTarget)
            : null,
        publishedCount: 0,
        pendingCount: 0,
      });
    } else if (extra.inSyllabus) {
      const existing = coverageMap.get(key);
      existing.inSyllabus = true;
      if (extra.stage && !existing.stage) existing.stage = extra.stage;
      if (
        !existing.customTarget &&
        Number.isFinite(Number(extra.customTarget)) &&
        Number(extra.customTarget) > 0
      ) {
        existing.customTarget = Number(extra.customTarget);
      }
    }

    return coverageMap.get(key);
  };

  // Seed expected topics from each exam's structured syllabus_json (#9, #25)
  exams.forEach((exam) => {
    const syllabus = Array.isArray(exam.syllabus_json) ? exam.syllabus_json : [];
    syllabus.forEach((entry) => {
      if (!entry || typeof entry !== 'object') return;
      const subj = entry.subject || 'General';
      const stage = entry.stage || '';
      const entryTarget = entry.target ?? entry.target_count ?? null;
      const topics = Array.isArray(entry.topics) ? entry.topics : [];

      topics.forEach((tItem) => {
        if (typeof tItem === 'string' && tItem.trim()) {
          ensureRow(exam.id, subj, tItem, {
            stage,
            inSyllabus: true,
            customTarget: entryTarget,
          });
        } else if (tItem && typeof tItem === 'object') {
          const tName = tItem.name || tItem.topic || tItem.title || '';
          if (tName.trim()) {
            ensureRow(exam.id, subj, tName, {
              stage,
              inSyllabus: true,
              customTarget: tItem.target ?? tItem.target_count ?? entryTarget,
            });
          }
        }
      });
    });
  });

  // Aggregate real mapped questions (#17 question_exam_map aware)
  let unmappedCount = 0;
  questions.forEach((q) => {
    const status = q.status ? String(q.status).toLowerCase() : 'published';
    if (status === 'archived' || status === 'rejected') return;

    const mappedExamIds = Array.from(lookup.examIdsByQuestion.get(q.id) ?? []);
    if (mappedExamIds.length === 0) {
      unmappedCount += 1;
      return;
    }

    const subj = q.subject || q.section_name || 'General';
    const top = q.topic || q.chapter_name || 'General / Unassigned';
    const isPublished = status === 'published';

    mappedExamIds.forEach((examId) => {
      const row = ensureRow(examId, subj, top);
      if (!row) return;
      if (isPublished) row.publishedCount += 1;
      else row.pendingCount += 1;
    });
  });

  const rows = Array.from(coverageMap.values()).sort((a, b) => {
    const examCmp = a.examName.localeCompare(b.examName);
    if (examCmp !== 0) return examCmp;
    const subjCmp = a.subject.localeCompare(b.subject);
    if (subjCmp !== 0) return subjCmp;
    return a.topic.localeCompare(b.topic);
  });

  return (
    <AdminCoverageClient
      exams={exams}
      rows={rows}
      unmappedCount={unmappedCount}
    />
  );
}
