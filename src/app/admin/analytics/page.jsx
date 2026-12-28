import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isAdminOrOwner } from '@/lib/rbac';
import AdminAnalyticsClient from '@/components/AdminAnalyticsClient';

export const dynamic = 'force-dynamic';

export default async function AdminAnalyticsPage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) redirect('/login?next=/admin/analytics');
  if (!isAdminOrOwner(role)) redirect('/admin');

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [examsRes, testsRes, attemptsRes, answersRes] =
    await Promise.allSettled([
      db.from('exams').select('id, name'),
      db.from('mock_tests').select('id, exam_id, title'),
      db
        .from('test_attempts')
        .select('id, test_id, status, score, accuracy')
        .order('started_at', { ascending: false })
        .limit(1000),
      db
        .from('attempt_answers')
        .select(
          'question_id, selected_option, questions(id, question_en, section_name, chapter_name, correct_option)'
        )
        .limit(2000),
    ]);

  const exams = examsRes.status === 'fulfilled' ? examsRes.value?.data ?? [] : [];
  const tests = testsRes.status === 'fulfilled' ? testsRes.value?.data ?? [] : [];
  const attempts =
    attemptsRes.status === 'fulfilled' ? attemptsRes.value?.data ?? [] : [];
  const answers =
    answersRes.status === 'fulfilled' ? answersRes.value?.data ?? [] : [];

  const examById = Object.fromEntries(exams.map((e) => [e.id, e]));
  const testById = Object.fromEntries(tests.map((t) => [t.id, t]));

  // Aggregate by Test & Exam
  const testAgg = new Map();
  const examAgg = new Map();

  attempts.forEach((a) => {
    const test = testById[a.test_id];
    const ex = test?.exam_id ? examById[test.exam_id] : null;
    const isSub = a.status === 'submitted';

    if (test) {
      if (!testAgg.has(test.id)) {
        testAgg.set(test.id, {
          id: test.id,
          title: test.title,
          examName: ex?.name || 'General',
          attempts: 0,
          submitted: 0,
          scoreSum: 0,
          accSum: 0,
        });
      }
      const row = testAgg.get(test.id);
      row.attempts += 1;
      if (isSub) {
        row.submitted += 1;
        row.scoreSum += Number(a.score || 0);
        row.accSum += Number(a.accuracy || 0);
      }
    }

    if (ex) {
      if (!examAgg.has(ex.id)) {
        examAgg.set(ex.id, {
          id: ex.id,
          name: ex.name,
          attempts: 0,
          submitted: 0,
          accSum: 0,
        });
      }
      const erow = examAgg.get(ex.id);
      erow.attempts += 1;
      if (isSub) {
        erow.submitted += 1;
        erow.accSum += Number(a.accuracy || 0);
      }
    }
  });

  const topExams = Array.from(examAgg.values())
    .map((e) => ({
      id: e.id,
      name: e.name,
      attempts: e.attempts,
      submitted: e.submitted,
      avgAccuracy: e.submitted > 0 ? Math.round(e.accSum / e.submitted) : 0,
    }))
    .sort((a, b) => b.attempts - a.attempts);

  const topTests = Array.from(testAgg.values())
    .map((t) => ({
      id: t.id,
      title: t.title,
      examName: t.examName,
      attempts: t.attempts,
      avgScore:
        t.submitted > 0 ? Number((t.scoreSum / t.submitted).toFixed(1)) : 0,
      avgAccuracy: t.submitted > 0 ? Math.round(t.accSum / t.submitted) : 0,
    }))
    .sort((a, b) => b.attempts - a.attempts);

  // Aggregate by Question
  const qAgg = new Map();
  answers.forEach((ans) => {
    const q = ans.questions;
    if (!q?.id) return;
    if (!qAgg.has(q.id)) {
      qAgg.set(q.id, {
        id: q.id,
        questionText: q.question_en || 'Question',
        subject: q.section_name || 'General',
        topic: q.chapter_name || '',
        totalResponses: 0,
        correctCount: 0,
        skippedCount: 0,
      });
    }
    const row = qAgg.get(q.id);
    row.totalResponses += 1;
    if (ans.selected_option === null || ans.selected_option === undefined) {
      row.skippedCount += 1;
    } else if (Number(ans.selected_option) === Number(q.correct_option)) {
      row.correctCount += 1;
    }
  });

  const qMetrics = Array.from(qAgg.values()).map((q) => {
    const attempted = q.totalResponses - q.skippedCount;
    return {
      ...q,
      accuracyPct:
        attempted > 0 ? Math.round((q.correctCount / attempted) * 100) : 0,
      skipPct:
        q.totalResponses > 0
          ? Math.round((q.skippedCount / q.totalResponses) * 100)
          : 0,
    };
  });

  const questionStats = [...qMetrics]
    .sort((a, b) => a.accuracyPct - b.accuracyPct)
    .slice(0, 100);
  const skippedQuestions = [...qMetrics]
    .sort((a, b) => b.skipPct - a.skipPct)
    .slice(0, 100);

  return (
    <AdminAnalyticsClient
      topExams={topExams}
      topTests={topTests}
      questionStats={questionStats}
      skippedQuestions={skippedQuestions}
    />
  );
}
