import { withTimeout } from '@/lib/async';
import {
  generateRoomCode,
  getBattleMarkingScheme,
  MAX_BATTLE_PARTICIPANTS,
  normalizeRoomCode,
} from '@/lib/battleRules';

const BLOCKED_STATUSES = new Set([
  'draft',
  'pending_review',
  'rejected',
  'archived',
]);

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

function matchesSubject(q, subject) {
  if (!subject || subject === 'all') return true;
  const target = String(subject).trim().toLowerCase();
  const s1 = String(q.subject || '').trim().toLowerCase();
  const s2 = String(q.section_name || '').trim().toLowerCase();
  return s1 === target || s2 === target || s1.includes(target) || s2.includes(target);
}

/**
 * Selects randomized published question IDs matching an optional examSlug & subject.
 */
export async function selectBattleQuestionIds(
  db,
  { examSlug = 'all', subject = 'all', count = 15 } = {}
) {
  const targetCount = Math.max(1, Math.min(50, Number(count) || 15));
  const cleanExamSlug = String(examSlug || 'all').trim();
  const cleanSubject = String(subject || 'all').trim();

  let candidateIds = new Set();

  if (cleanExamSlug && cleanExamSlug !== 'all' && !cleanExamSlug.startsWith('university:')) {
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
      const [mapSettled, directSettled] = await Promise.allSettled([
        withTimeout(
          db
            .from('question_exam_map')
            .select('question_id')
            .eq('exam_id', examRow.id)
            .limit(1200),
          5000,
          { data: [] }
        ),
        withTimeout(
          db
            .from('questions')
            .select('id, mock_tests!inner(exam_id)')
            .eq('mock_tests.exam_id', examRow.id)
            .limit(800),
          5000,
          { data: [] }
        ),
      ]);

      if (mapSettled.status === 'fulfilled') {
        (mapSettled.value?.data ?? []).forEach((r) => {
          if (r?.question_id) candidateIds.add(r.question_id);
        });
      }
      if (directSettled.status === 'fulfilled') {
        (directSettled.value?.data ?? []).forEach((r) => {
          if (r?.id) candidateIds.add(r.id);
        });
      }

      if (candidateIds.size === 0) {
        const { data: testIdsRes } = await withTimeout(
          db
            .from('mock_tests')
            .select('id')
            .eq('exam_id', examRow.id)
            .eq('is_published', true)
            .limit(40),
          5000,
          { data: [] }
        );
        const testIds = (testIdsRes ?? []).map((t) => t.id);
        if (testIds.length > 0) {
          const { data: mtqRows } = await withTimeout(
            db
              .from('mock_test_questions')
              .select('question_id')
              .in('test_id', testIds)
              .limit(1000),
            5000,
            { data: [] }
          );
          (mtqRows ?? []).forEach((r) => {
            if (r?.question_id) candidateIds.add(r.question_id);
          });
        }
      }
    }
  } else if (cleanExamSlug.startsWith('university:')) {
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
            .eq('is_published', true)
            .limit(50);
          const testIds = (testRows ?? []).map((t) => t.id);
          if (testIds.length > 0) {
            const { data: mtqRows } = await db
              .from('mock_test_questions')
              .select('question_id')
              .in('test_id', testIds)
              .limit(1000);
            (mtqRows ?? []).forEach((r) => {
              if (r?.question_id) candidateIds.add(r.question_id);
            });
          }
        }
      }
    }
  }

  let examPoolRows = [];
  if (candidateIds.size > 0) {
    const idList = Array.from(candidateIds).slice(0, 600);
    const { data } = await withTimeout(
      db
        .from('questions')
        .select('id, subject, section_name, status')
        .in('id', idList),
      6000,
      { data: [] }
    );
    examPoolRows = (data ?? []).filter(isUsableQuestion);
  }

  const pickedSet = new Set();
  const subjectMatched = examPoolRows
    .filter((q) => matchesSubject(q, cleanSubject))
    .map((q) => q.id);

  shuffleIds(subjectMatched)
    .slice(0, targetCount)
    .forEach((id) => pickedSet.add(id));

  // Top up from the selected exam if subject filter yielded fewer than targetCount
  if (pickedSet.size < targetCount && examPoolRows.length > 0) {
    shuffleIds(examPoolRows.map((q) => q.id)).forEach((id) => {
      if (pickedSet.size < targetCount) pickedSet.add(id);
    });
  }

  // Fallback to general published questions if still under targetCount
  if (pickedSet.size < targetCount) {
    const { data: generalRows } = await withTimeout(
      db
        .from('questions')
        .select('id, subject, section_name, status')
        .limit(800),
      6000,
      { data: [] }
    );
    const usableGeneral = (generalRows ?? []).filter(isUsableQuestion);
    const generalSubj = usableGeneral
      .filter((q) => matchesSubject(q, cleanSubject))
      .map((q) => q.id);

    shuffleIds(generalSubj).forEach((id) => {
      if (pickedSet.size < targetCount) pickedSet.add(id);
    });

    if (pickedSet.size < targetCount) {
      shuffleIds(usableGeneral.map((q) => q.id)).forEach((id) => {
        if (pickedSet.size < targetCount) pickedSet.add(id);
      });
    }
  }

  return Array.from(pickedSet).slice(0, targetCount);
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
  const questionIds = await selectBattleQuestionIds(db, {
    examSlug,
    subject,
    count,
  });

  if (questionIds.length === 0) {
    return { error: 'No published questions available to start a battle room.' };
  }

  const roomTitle =
    String(title || '').trim() ||
    `${
      examSlug === 'all'
        ? 'All Exams Mixed'
        : examSlug.replace(/^university:/, '').toUpperCase()
    }${subject && subject !== 'all' ? ` • ${subject}` : ''} (${questionIds.length} Qs)`;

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
        subject: subject && subject !== 'all' ? subject : null,
        title: roomTitle,
        question_ids: questionIds,
        duration_seconds: Math.max(120, Number(durationSeconds) || 720),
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

  return { room };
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
