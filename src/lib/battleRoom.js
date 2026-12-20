import { withTimeout } from '@/lib/async';
import {
  generateRoomCode,
  getBattleMarkingScheme,
  MAX_BATTLE_PARTICIPANTS,
  normalizeRoomCode,
} from '@/lib/battleRules';
import { questionStrictlyMatchesSubject } from '@/lib/subjectMatch';

const BLOCKED_STATUSES = new Set([
  'draft',
  'pending_review',
  'rejected',
  'archived',
]);
const PAGE_SIZE = 1000;
const ID_CHUNK_SIZE = 500;
const MAX_PAGES = 25;

function shuffleIds(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function isUsableQuestion(q) {
  if (!q?.id) return false;
  if (q.status && BLOCKED_STATUSES.has(String(q.status).toLowerCase())) {
    return false;
  }
  return true;
}

async function fetchPaginated(makeQuery) {
  const all = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await withTimeout(
      makeQuery(from, to),
      6000,
      { data: [], error: null }
    );
    if (error || !Array.isArray(data) || data.length === 0) break;
    all.push(...data);
    if (data.length < PAGE_SIZE) break;
  }
  return all;
}

async function fetchQuestionMetaByIds(db, idList) {
  const rows = [];
  for (let i = 0; i < idList.length; i += ID_CHUNK_SIZE) {
    const chunk = idList.slice(i, i + ID_CHUNK_SIZE);
    const { data, error } = await withTimeout(
      db
        .from('questions')
        .select('id, subject, section_name, status')
        .in('id', chunk),
      6000,
      { data: [], error: null }
    );
    if (!error && Array.isArray(data)) {
      rows.push(...data);
    }
  }
  return rows.filter(isUsableQuestion);
}

/**
 * Strictly selects randomized published question IDs matching BOTH examSlug AND subject.
 * ZERO cross-subject padding or fallback: if fewer matching questions exist than requested,
 * caps strictly to available matching count.
 */
export async function selectBattleQuestionIds(
  db,
  { examSlug = 'all', subject = 'all', count = 15 } = {}
) {
  const targetCount = Math.max(1, Math.min(50, Number(count) || 15));
  const cleanExamSlug = String(examSlug || 'all').trim();
  const cleanSubject = String(subject || 'all').trim();
  const hasExamFilter = Boolean(cleanExamSlug && cleanExamSlug !== 'all');
  const hasSubjectFilter = Boolean(cleanSubject && cleanSubject !== 'all');

  let poolRows = [];

  if (hasExamFilter && !cleanExamSlug.startsWith('university:')) {
    const { data: examRow } = await withTimeout(
      db
        .from('exams')
        .select('id, name, slug')
        .eq('slug', cleanExamSlug)
        .maybeSingle(),
      5000,
      { data: null }
    );

    if (examRow?.id) {
      const candidateIds = new Set();

      const [mapRows, testRows] = await Promise.all([
        fetchPaginated((from, to) =>
          db
            .from('question_exam_map')
            .select('question_id')
            .eq('exam_id', examRow.id)
            .order('question_id', { ascending: true })
            .range(from, to)
        ),
        fetchPaginated((from, to) =>
          db
            .from('mock_tests')
            .select('id')
            .eq('exam_id', examRow.id)
            .eq('is_published', true)
            .order('id', { ascending: true })
            .range(from, to)
        ),
      ]);

      mapRows.forEach((r) => {
        if (r?.question_id) candidateIds.add(r.question_id);
      });

      const testIds = testRows.map((t) => t.id).filter(Boolean);
      if (testIds.length > 0 && candidateIds.size === 0) {
        for (let i = 0; i < testIds.length; i += 100) {
          const batch = testIds.slice(i, i + 100);
          const mtqRows = await fetchPaginated((from, to) =>
            db
              .from('mock_test_questions')
              .select('question_id')
              .in('test_id', batch)
              .range(from, to)
          );
          mtqRows.forEach((r) => {
            if (r?.question_id) candidateIds.add(r.question_id);
          });
        }
      }

      if (candidateIds.size > 0) {
        poolRows = await fetchQuestionMetaByIds(db, Array.from(candidateIds));
      }
    }
  } else if (hasExamFilter && cleanExamSlug.startsWith('university:')) {
    const courseSlug = cleanExamSlug.replace(/^university:/, '').trim();
    const { data: courseRow } = await withTimeout(
      db.from('university_courses').select('id').eq('slug', courseSlug).maybeSingle(),
      5000,
      { data: null }
    );
    if (courseRow?.id) {
      const { data: semRows } = await db
        .from('university_semesters')
        .select('id')
        .eq('course_id', courseRow.id);
      const semIds = (semRows ?? []).map((s) => s.id);
      if (semIds.length > 0) {
        const { data: subjRows } = await db
          .from('university_subjects')
          .select('id')
          .in('semester_id', semIds);
        const subjIds = (subjRows ?? []).map((s) => s.id);
        if (subjIds.length > 0) {
          const { data: testRows } = await db
            .from('mock_tests')
            .select('id')
            .in('university_subject_id', subjIds)
            .eq('is_published', true);
          const testIds = (testRows ?? []).map((t) => t.id);
          if (testIds.length > 0) {
            const candidateIds = new Set();
            for (let i = 0; i < testIds.length; i += 100) {
              const batch = testIds.slice(i, i + 100);
              const mtqRows = await fetchPaginated((from, to) =>
                db
                  .from('mock_test_questions')
                  .select('question_id')
                  .in('test_id', batch)
                  .range(from, to)
              );
              mtqRows.forEach((r) => {
                if (r?.question_id) candidateIds.add(r.question_id);
              });
            }
            if (candidateIds.size > 0) {
              poolRows = await fetchQuestionMetaByIds(db, Array.from(candidateIds));
            }
          }
        }
      }
    }
  } else {
    const allRows = await fetchPaginated((from, to) =>
      db
        .from('questions')
        .select('id, subject, section_name, status')
        .order('id', { ascending: true })
        .range(from, to)
    );
    poolRows = allRows.filter(isUsableQuestion);
  }

  const matchedIds = Array.from(
    new Set(
      (hasSubjectFilter
        ? poolRows.filter((q) => questionStrictlyMatchesSubject(q, cleanSubject))
        : poolRows
      ).map((q) => q.id)
    )
  );

  return shuffleIds(matchedIds).slice(0, targetCount);
}

export async function createBattleRoomRecord(
  db,
  {
    userId,
    displayName,
    examSlug = 'all',
    subject = 'all',
    count = 15,
    durationSeconds = 720,
    title = '',
  }
) {
  const cleanSubject = String(subject || 'all').trim();
  const hasSubject = cleanSubject && cleanSubject !== 'all';
  const requestedCount = Math.max(1, Math.min(50, Number(count) || 15));

  const questionIds = await selectBattleQuestionIds(db, {
    examSlug,
    subject: cleanSubject,
    count: requestedCount,
  });

  if (questionIds.length === 0) {
    return {
      notFound: true,
      error: hasSubject
        ? `No ${cleanSubject} questions found for this selection. Try choosing another exam or "All Subjects".`
        : 'No published questions available to start a battle room.',
    };
  }

  const actualCount = questionIds.length;
  const baseTitle = String(title || '')
    .trim()
    .replace(/\(\d+\s*Qs\)$/i, '')
    .trim();
  const roomTitle = `${
    baseTitle ||
    `${
      examSlug === 'all'
        ? 'All Exams Mixed'
        : examSlug.replace(/^university:/, '').toUpperCase()
    }${hasSubject ? ` • ${cleanSubject}` : ''}`
  } (${actualCount} Qs)`;

  const safeDuration =
    actualCount < requestedCount
      ? Math.max(120, Math.round(((Number(durationSeconds) || 720) * actualCount) / requestedCount))
      : Math.max(120, Number(durationSeconds) || 720);

  let room = null;
  let lastError = null;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateRoomCode(6);
    const { data, error } = await db
      .from('battle_rooms')
      .insert({
        room_code: code,
        host_user_id: userId,
        exam_slug: examSlug || 'all',
        subject: hasSubject ? cleanSubject : null,
        title: roomTitle,
        question_ids: questionIds,
        duration_seconds: safeDuration,
        status: 'waiting',
      })
      .select('*')
      .single();

    if (!error && data) {
      room = data;
      break;
    }
    lastError = error;
  }

  if (!room) {
    return { error: lastError?.message || 'Failed to create battle room.' };
  }

  const { error: partErr } = await db.from('battle_participants').upsert(
    {
      room_id: room.id,
      user_id: userId,
      display_name: displayName || 'Host',
    },
    { onConflict: 'room_id,user_id' }
  );

  if (partErr) {
    return { error: partErr.message || 'Failed to join created battle room.' };
  }

  return {
    room,
    availableCount: actualCount,
    requestedCount,
    capped: actualCount < requestedCount,
    notice:
      actualCount < requestedCount
        ? `Only ${actualCount} ${hasSubject ? cleanSubject : ''} questions found — created a ${actualCount}-question battle instead.`
        : null,
  };
}

export async function hydrateBattleRoomState(
  db,
  rawCode,
  currentUser = null,
  { autoJoin = false } = {}
) {
  const code = normalizeRoomCode(rawCode);
  if (!code) return { notFound: true };

  const { data: room, error: roomErr } = await withTimeout(
    db.from('battle_rooms').select('*').eq('room_code', code).maybeSingle(),
    6000,
    { data: null, error: null }
  );

  if (roomErr || !room) {
    return { notFound: true };
  }

  const fetchParticipants = async () => {
    const { data } = await withTimeout(
      db
        .from('battle_participants')
        .select('*')
        .eq('room_id', room.id)
        .order('joined_at', { ascending: true }),
      6000,
      { data: [] }
    );
    return data ?? [];
  };

  let participants = await fetchParticipants();
  let roomFull = false;

  if (autoJoin && currentUser?.id) {
    const alreadyIn = participants.some((p) => p.user_id === currentUser.id);
    if (!alreadyIn) {
      if (participants.length >= MAX_BATTLE_PARTICIPANTS) {
        roomFull = true;
      } else if (room.status !== 'completed') {
        await db.from('battle_participants').upsert(
          {
            room_id: room.id,
            user_id: currentUser.id,
            display_name: currentUser.displayName || 'Challenger',
          },
          { onConflict: 'room_id,user_id' }
        );
        participants = await fetchParticipants();
      }
    }
  }

  const me = currentUser?.id
    ? participants.find((p) => p.user_id === currentUser.id) || null
    : null;
  const canRevealSolutions = Boolean(me?.is_finished || room.status === 'completed');

  const rawQIds = Array.isArray(room.question_ids) ? room.question_ids : [];
  let questions = [];

  if (rawQIds.length > 0) {
    const fields = canRevealSolutions
      ? 'id, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, subject, section_name, topic, image_url, passage_en, passage_hi'
      : 'id, question_en, question_hi, options_en, options_hi, subject, section_name, topic, image_url, passage_en, passage_hi';

    const { data: qRows } = await withTimeout(
      db.from('questions').select(fields).in('id', rawQIds),
      6000,
      { data: [] }
    );

    const byId = new Map((qRows ?? []).map((q) => [String(q.id), q]));
    questions = rawQIds.map((id) => byId.get(String(id))).filter(Boolean);
  }

  return {
    notFound: false,
    roomFull,
    room,
    participants,
    questions,
    marking: getBattleMarkingScheme(room.exam_slug),
  };
}
