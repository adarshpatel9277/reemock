'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Download,
  Edit3,
  FileJson,
  FileSpreadsheet,
  FolderTree,
  Layers,
  ListChecks,
  Plus,
  Radio,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  buildSampleCsvContent,
  normalizeJsonQuestions,
  normalizeSheetRows,
} from '@/lib/questionImport';
import { getExamPatternPills } from '@/lib/catalogData';
import AdminField from '@/components/AdminField';
import AdminPaginationBar from '@/components/AdminPaginationBar';
import AdminSlotQuestionStudio from '@/components/AdminSlotQuestionStudio';

const MOCKS_PAGE_SIZE = 25;

const NEGATIVE_MARK_PRESETS = [0, 0.25, 0.33, 0.5];

function toDatetimeLocalValue(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

const SAMPLE_QUESTIONS_TEMPLATE = [
  {
    section_name: 'Quantitative Aptitude',
    chapter_name: 'Percentage',
    topic_name: 'Basic Percentage',
    question_order: 1,
    question_en: 'If 25% of a number is 75, what is 40% of that number?',
    question_hi: 'Optional Hindi question text',
    options_en: ['100', '120', '140', '150'],
    options_hi: ['100', '120', '140', '150'],
    correct_option: 1,
    explanation_en: 'Number = 75 * 4 = 300. 40% of 300 = 120.',
    explanation_hi: 'Optional Hindi explanation text',
    image_url: '',
    video_solution_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  },
];

export default function AdminTestsClient({
  initialCategories = [],
  initialExams = [],
  initialExamSubjects = [],
  initialSlotsIndex = {},
  initialBatches = [],
  initialTests = [],
  isAdmin = false,
}) {
  const router = useRouter();
  const [studioMode, setStudioMode] = useState(
    initialCategories.length > 0 ? 'slots' : 'classic'
  );
  const [tests, setTests] = useState(initialTests);
  const [testsPage, setTestsPage] = useState(1);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Slot Drill-Down Studio state
  const [slotsIndex, setSlotsIndex] = useState(initialSlotsIndex);
  const [slotCatId, setSlotCatId] = useState(initialCategories[0]?.id || '');

  const examsInCategory = useMemo(
    () =>
      initialExams.filter((ex) =>
        slotCatId ? ex.category_id === slotCatId : true
      ),
    [initialExams, slotCatId]
  );

  const [slotExamId, setSlotExamId] = useState(
    initialExams.find((ex) => ex.category_id === initialCategories[0]?.id)?.id ||
      initialExams[0]?.id ||
      ''
  );

  const activeSlotExam = useMemo(
    () => initialExams.find((ex) => ex.id === slotExamId) || examsInCategory[0] || null,
    [initialExams, examsInCategory, slotExamId]
  );

  const subjectsForExam = useMemo(
    () =>
      activeSlotExam
        ? initialExamSubjects.filter((s) => s.exam_id === activeSlotExam.id)
        : [],
    [initialExamSubjects, activeSlotExam]
  );

  const [slotSubjectId, setSlotSubjectId] = useState('full');

  const activeSlotSubject = useMemo(() => {
    if (!activeSlotExam || slotSubjectId === 'full') return null;
    return subjectsForExam.find((s) => s.id === slotSubjectId) || null;
  }, [activeSlotExam, subjectsForExam, slotSubjectId]);

  function handleSlotCategoryChange(nextCatId) {
    setSlotCatId(nextCatId);
    const firstExam = initialExams.find((ex) => ex.category_id === nextCatId);
    setSlotExamId(firstExam?.id || '');
    setSlotSubjectId('full');
  }

  function handleSlotExamChange(nextExamId) {
    setSlotExamId(nextExamId);
    setSlotSubjectId('full');
  }

  function handleCompetitiveSlotUpdated(slotNum, testObj, qCount) {
    if (!activeSlotExam) return;
    const bucketKey = activeSlotSubject ? activeSlotSubject.id : 'full';
    setSlotsIndex((prev) => ({
      ...prev,
      [activeSlotExam.id]: {
        ...(prev[activeSlotExam.id] || {}),
        [bucketKey]: {
          ...(prev[activeSlotExam.id]?.[bucketKey] || {}),
          [slotNum]: { ...testObj, questionCount: qCount },
        },
      },
    }));
  }

  // Mock Test Form
  const [editingTestId, setEditingTestId] = useState(null);
  const [testExamId, setTestExamId] = useState(initialExams[0]?.id ?? '');
  const [testBatchId, setTestBatchId] = useState('');
  const [testTitle, setTestTitle] = useState('');
  const [testType, setTestType] = useState('full_mock');
  const [durationMin, setDurationMin] = useState(60);
  const [totalMarks, setTotalMarks] = useState('');
  const [posMarks, setPosMarks] = useState(2);
  const [negMarks, setNegMarks] = useState(0.5);
  const [cutoffMarks, setCutoffMarks] = useState('');
  const [testYear, setTestYear] = useState('');
  const [testShift, setTestShift] = useState('');
  const [testIsFree, setTestIsFree] = useState(true);
  const [testIsPublished, setTestIsPublished] = useState(true);
  const [scheduleMode, setScheduleMode] = useState('regular');
  const [liveStartsAt, setLiveStartsAt] = useState('');
  const [liveEndsAt, setLiveEndsAt] = useState('');
  const [savingTest, setSavingTest] = useState(false);

  const testIsLive = scheduleMode === 'live';
  const testIsDailyQuiz = scheduleMode === 'daily';

  // Question Form & Loaded Question List
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [qTestId, setQTestId] = useState(initialTests[0]?.id ?? '');
  const [qSection, setQSection] = useState('General Intelligence');
  const [qChapter, setQChapter] = useState('');
  const [qTopic, setQTopic] = useState('');
  const [qOrder, setQOrder] = useState(1);
  const [qEn, setQEn] = useState('');
  const [qHi, setQHi] = useState('');
  const [optsEn, setOptsEn] = useState(['', '', '', '']);
  const [optsHi, setOptsHi] = useState(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState(0);
  const [expEn, setExpEn] = useState('');
  const [expHi, setExpHi] = useState('');
  const [qImageUrl, setQImageUrl] = useState('');
  const [qVideoUrl, setQVideoUrl] = useState('');
  const [savingQ, setSavingQ] = useState(false);

  const [loadedQuestionsTestId, setLoadedQuestionsTestId] = useState('');
  const [loadedQuestions, setLoadedQuestions] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  // Bulk JSON / CSV / Excel Upload
  const [bulkTestId, setBulkTestId] = useState(initialTests[0]?.id ?? '');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkPreviewRows, setBulkPreviewRows] = useState([]);
  const [bulkFileName, setBulkFileName] = useState('');

  function notify(msg, isError = false) {
    if (isError) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  }

  function resetTestForm() {
    setEditingTestId(null);
    setTestBatchId('');
    setTestTitle('');
    setTestType('full_mock');
    setDurationMin(60);
    setTotalMarks('');
    setPosMarks(2);
    setNegMarks(0.5);
    setCutoffMarks('');
    setTestYear('');
    setTestShift('');
    setTestIsFree(true);
    setTestIsPublished(true);
    setScheduleMode('regular');
    setLiveStartsAt('');
    setLiveEndsAt('');
  }

  function startEditTest(test) {
    setEditingTestId(test.id);
    setTestExamId(test.exam_id || '');
    setTestBatchId(test.batch_id || '');
    setTestTitle(test.title || '');
    setTestType(test.test_type || 'full_mock');
    setDurationMin(test.duration_minutes ?? 60);
    setTotalMarks(
      test.total_marks !== null && test.total_marks !== undefined
        ? String(test.total_marks)
        : ''
    );
    setPosMarks(test.positive_marks ?? 2);
    setNegMarks(test.negative_marks ?? 0.5);
    setCutoffMarks(
      test.cutoff_marks !== null && test.cutoff_marks !== undefined
        ? String(test.cutoff_marks)
        : ''
    );
    setTestYear(test.year ? String(test.year) : '');
    setTestShift(test.shift || '');
    setTestIsFree(Boolean(test.is_free));
    setTestIsPublished(Boolean(test.is_published));
    if (test.is_live) {
      setScheduleMode('live');
    } else if (test.is_daily_quiz) {
      setScheduleMode('daily');
    } else {
      setScheduleMode('regular');
    }
    setLiveStartsAt(toDatetimeLocalValue(test.live_starts_at));
    setLiveEndsAt(toDatetimeLocalValue(test.live_ends_at));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSaveTest(e) {
    e.preventDefault();
    setSavingTest(true);
    try {
      const payload = {
        exam_id: testExamId || null,
        batch_id: testBatchId || null,
        title: testTitle.trim(),
        test_type: testType,
        duration_minutes: Number(durationMin) || 60,
        total_marks:
          totalMarks !== '' && Number.isFinite(Number(totalMarks))
            ? Number(totalMarks)
            : null,
        positive_marks: Number(posMarks) || 1,
        negative_marks: Number(negMarks) || 0,
        cutoff_marks:
          cutoffMarks !== '' && Number.isFinite(Number(cutoffMarks))
            ? Number(cutoffMarks)
            : null,
        year: testYear ? Number(testYear) : null,
        shift: testShift.trim() || null,
        is_free: testIsFree,
        is_published: testIsPublished,
        is_live: testIsLive,
        live_starts_at:
          testIsLive && liveStartsAt
            ? new Date(liveStartsAt).toISOString()
            : null,
        live_ends_at:
          testIsLive && liveEndsAt ? new Date(liveEndsAt).toISOString() : null,
        is_daily_quiz: testIsDailyQuiz,
      };

      const res = await fetch('/api/admin/mocks', {
        method: editingTestId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'test',
          ...(editingTestId ? { id: editingTestId } : {}),
          payload,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data?.test) {
        notify(data?.error || 'Could not save mock test.', true);
        return;
      }

      if (editingTestId) {
        setTests((prev) =>
          prev.map((t) => (t.id === editingTestId ? data.test : t))
        );
        notify(`Updated mock test "${data.test.title}".`);
      } else {
        setTests((prev) => [data.test, ...prev]);
        if (!qTestId) setQTestId(data.test.id);
        if (!bulkTestId) setBulkTestId(data.test.id);
        notify(`Created mock test "${data.test.title}".`);
      }
      resetTestForm();
      router.refresh();
    } finally {
      setSavingTest(false);
    }
  }

  async function handleTogglePublish(test) {
    const res = await fetch('/api/admin/mocks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'test',
        id: test.id,
        payload: { is_published: !test.is_published },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data?.error || 'Could not update publish status.', true);
      return;
    }

    setTests((prev) =>
      prev.map((t) =>
        t.id === test.id ? { ...t, is_published: !t.is_published } : t
      )
    );
    notify(
      `"${test.title}" is now ${!test.is_published ? 'published' : 'draft'}.`
    );
  }

  async function handleDeleteTest(test) {
    if (
      !window.confirm(
        `Delete mock test "${test.title}" and all its questions?`
      )
    ) {
      return;
    }

    const res = await fetch(
      `/api/admin/mocks?kind=test&id=${encodeURIComponent(test.id)}`,
      { method: 'DELETE' }
    );
    const data = await res.json();
    if (!res.ok) {
      notify(data?.error || 'Could not delete mock test.', true);
      return;
    }
    setTests((prev) => prev.filter((t) => t.id !== test.id));
    if (editingTestId === test.id) resetTestForm();
    if (loadedQuestionsTestId === test.id) {
      setLoadedQuestionsTestId('');
      setLoadedQuestions([]);
    }
    notify(`Deleted mock test "${test.title}".`);
    router.refresh();
  }

  async function loadQuestionsForTest(testId) {
    if (!testId) return;
    setLoadingQuestions(true);
    setQTestId(testId);
    try {
      const res = await fetch(
        `/api/admin/mocks?testId=${encodeURIComponent(testId)}`
      );
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Could not load questions.', true);
        return;
      }
      setLoadedQuestionsTestId(testId);
      setLoadedQuestions(data.questions ?? []);
    } finally {
      setLoadingQuestions(false);
    }
  }

  function resetQuestionForm() {
    setEditingQuestionId(null);
    setQChapter('');
    setQTopic('');
    setQEn('');
    setQHi('');
    setOptsEn(['', '', '', '']);
    setOptsHi(['', '', '', '']);
    setQCorrect(0);
    setExpEn('');
    setExpHi('');
    setQImageUrl('');
    setQVideoUrl('');
  }

  function startEditQuestion(q) {
    setEditingQuestionId(q.id);
    setQTestId(q.test_id);
    setQSection(q.section_name || 'General');
    setQChapter(q.chapter_name || '');
    setQTopic(q.topic_name || '');
    setQOrder(q.question_order || 1);
    setQEn(q.question_en || '');
    setQHi(q.question_hi || '');
    setOptsEn(
      Array.isArray(q.options_en) && q.options_en.length === 4
        ? q.options_en
        : ['', '', '', '']
    );
    setOptsHi(
      Array.isArray(q.options_hi) && q.options_hi.length === 4
        ? q.options_hi
        : ['', '', '', '']
    );
    setQCorrect(Number(q.correct_option ?? 0));
    setExpEn(q.explanation_en || '');
    setExpHi(q.explanation_hi || '');
    setQImageUrl(q.image_url || '');
    setQVideoUrl(q.video_solution_url || '');
  }

  async function handleSaveQuestion(e) {
    e.preventDefault();
    if (!qTestId) {
      notify('Please select a target Mock Test first.', true);
      return;
    }
    setSavingQ(true);
    try {
      const payload = {
        test_id: qTestId,
        section_name: qSection.trim() || 'General',
        chapter_name: qChapter.trim() || null,
        topic_name: qTopic.trim() || null,
        question_order: Number(qOrder) || 1,
        question_en: qEn.trim(),
        question_hi: qHi.trim() || null,
        options_en: optsEn.map((o) => o.trim()),
        options_hi: optsHi.some((o) => o.trim())
          ? optsHi.map((o) => o.trim())
          : null,
        correct_option: Number(qCorrect),
        explanation_en: expEn.trim() || null,
        explanation_hi: expHi.trim() || null,
        image_url: qImageUrl.trim() || null,
        video_solution_url: qVideoUrl.trim() || null,
      };

      const res = await fetch('/api/admin/mocks', {
        method: editingQuestionId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'question',
          ...(editingQuestionId ? { id: editingQuestionId } : {}),
          payload,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.question) {
        notify(data?.error || 'Could not save question.', true);
        return;
      }

      if (loadedQuestionsTestId === qTestId) {
        if (editingQuestionId) {
          setLoadedQuestions((prev) =>
            prev.map((q) => (q.id === editingQuestionId ? data.question : q))
          );
        } else {
          setLoadedQuestions((prev) => [...prev, data.question]);
        }
      }

      if (editingQuestionId) {
        notify('Updated question successfully.');
      } else {
        setQOrder((prev) => Number(prev) + 1);
        notify('Added bilingual question successfully.');
      }
      resetQuestionForm();
    } finally {
      setSavingQ(false);
    }
  }

  async function handleDeleteQuestion(q) {
    if (!window.confirm(`Delete Question #${q.question_order}?`)) return;
    const res = await fetch(
      `/api/admin/mocks?kind=question&id=${encodeURIComponent(q.id)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      setLoadedQuestions((prev) => prev.filter((item) => item.id !== q.id));
      if (editingQuestionId === q.id) resetQuestionForm();
      notify('Deleted question.');
    }
  }

  function triggerBlobDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadSampleJson() {
    triggerBlobDownload(
      'reemock-questions-template.json',
      JSON.stringify(SAMPLE_QUESTIONS_TEMPLATE, null, 2),
      'application/json'
    );
  }

  function downloadSampleCsv() {
    triggerBlobDownload(
      'reemock-questions-template.csv',
      buildSampleCsvContent(),
      'text/csv;charset=utf-8;'
    );
  }

  async function handleBulkFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setBulkBusy(true);
    try {
      const lowerName = file.name.toLowerCase();
      let normalized = [];

      if (lowerName.endsWith('.json')) {
        const parsed = JSON.parse(await file.text());
        normalized = normalizeJsonQuestions(parsed);
      } else if (
        lowerName.endsWith('.csv') ||
        lowerName.endsWith('.xlsx') ||
        lowerName.endsWith('.xls')
      ) {
        const XLSX = await import('xlsx');
        let workbook;
        if (lowerName.endsWith('.csv')) {
          const text = await file.text();
          workbook = XLSX.read(text.replace(/^\uFEFF/, ''), { type: 'string' });
        } else {
          const buffer = await file.arrayBuffer();
          workbook = XLSX.read(buffer, { type: 'array' });
        }
        const firstSheetName = workbook.SheetNames?.[0];
        if (!firstSheetName) {
          throw new Error('No worksheet found inside the uploaded file.');
        }
        const rawRows = XLSX.utils.sheet_to_json(
          workbook.Sheets[firstSheetName],
          { defval: '' }
        );
        normalized = normalizeSheetRows(rawRows);
      } else {
        throw new Error('Please upload a .json, .csv, or .xlsx file.');
      }

      setBulkPreviewRows(normalized);
      setBulkFileName(file.name);
      notify(
        `Parsed ${normalized.length} questions from "${file.name}". Ready to upload.`
      );
    } catch (err) {
      setBulkPreviewRows([]);
      setBulkFileName('');
      notify(err.message || 'Failed to parse bulk upload file.', true);
    } finally {
      setBulkBusy(false);
      e.target.value = '';
    }
  }

  async function handleConfirmBulkUpload() {
    if (!bulkTestId) {
      notify('Select a Target Mock Test before uploading.', true);
      return;
    }
    if (bulkPreviewRows.length === 0) {
      notify('Select a .json, .csv, or .xlsx file first.', true);
      return;
    }

    setBulkBusy(true);
    try {
      const rows = bulkPreviewRows.map((row) => ({
        ...row,
        test_id: bulkTestId,
      }));

      const res = await fetch('/api/admin/mocks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'question_bulk', rows }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Failed to insert bulk questions.', true);
        return;
      }

      notify(`Bulk uploaded ${rows.length} questions successfully.`);
      setBulkPreviewRows([]);
      setBulkFileName('');
      if (loadedQuestionsTestId === bulkTestId) {
        loadQuestionsForTest(bulkTestId);
      }
    } catch (err) {
      notify(err.message || 'Failed to insert bulk questions.', true);
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0E1324]">
            Mock Tests &amp; Bilingual Questions
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, publish, or delete mock tests and individual questions,
            or bulk-import Excel, CSV, and JSON sheets.
          </p>
        </div>

        {isAdmin && (
          <Link
            href="/admin/exams"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0E1324] shadow-sm hover:border-[#FF6B00] hover:text-[#FF6B00]"
          >
            <FolderTree className="h-4 w-4 text-[#FF6B00]" />
            <span>Manage Exams &amp; Categories</span>
          </Link>
        )}
      </div>

      {/* Mode Switcher: 4-Level Slot Studio vs Classic / Live / Daily */}
      <div className="inline-flex flex-wrap gap-1.5 rounded-lg border border-[#E2E8F0] bg-white p-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => setStudioMode('slots')}
          className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-bold transition ${
            studioMode === 'slots'
              ? 'bg-[#0E1324] text-white'
              : 'text-slate-600 hover:bg-[#F8FAFC] hover:text-[#0E1324]'
          }`}
        >
          <Layers className="h-3.5 w-3.5 text-[#FF6B00]" />
          <span>Slot Drill-Down Studio (#001 – #050)</span>
        </button>
        <button
          type="button"
          onClick={() => setStudioMode('classic')}
          className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-bold transition ${
            studioMode === 'classic'
              ? 'bg-[#0E1324] text-white'
              : 'text-slate-600 hover:bg-[#F8FAFC] hover:text-[#0E1324]'
          }`}
        >
          <Radio className="h-3.5 w-3.5 text-emerald-500" />
          <span>All Tests, Live &amp; Daily Quizzes ({tests.length})</span>
        </button>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {studioMode === 'slots' && initialCategories.length > 0 && (
        <div className="space-y-6">
          <div className="grid gap-4 rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-xs sm:grid-cols-3">
            <AdminField label="1. Select Category" required>
              <select
                value={slotCatId}
                onChange={(e) => handleSlotCategoryChange(e.target.value)}
                className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-bold text-[#0E1324]"
              >
                {initialCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </AdminField>

            <AdminField label="2. Select Exam" required>
              <select
                value={activeSlotExam?.id || ''}
                onChange={(e) => handleSlotExamChange(e.target.value)}
                className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-bold text-[#0E1324]"
              >
                {examsInCategory.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </select>
            </AdminField>

            <AdminField label="3. Select Subject" required>
              <select
                value={slotSubjectId}
                onChange={(e) => setSlotSubjectId(e.target.value)}
                className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-bold text-[#0E1324]"
              >
                <option value="full">Full-Length Mocks (All Sections)</option>
                {subjectsForExam.map((subj) => (
                  <option key={subj.id} value={subj.id}>
                    {subj.name} ({subj.question_count} Qs)
                  </option>
                ))}
              </select>
            </AdminField>

            {activeSlotExam && (
              <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
                  2026 Pattern Defaults:
                </span>
                {getExamPatternPills(activeSlotExam).map((pill) => (
                  <span
                    key={pill}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F3F8FF] px-2.5 py-1 text-xs font-bold text-[#0E1324]"
                  >
                    {pill}
                  </span>
                ))}
              </div>
            )}
          </div>

          {activeSlotExam && (
            <AdminSlotQuestionStudio
              key={`comp-${activeSlotExam.id}-${activeSlotSubject?.id || 'full'}`}
              apiBase="/api/admin/mocks"
              scopeKey={`comp-${activeSlotExam.id}-${activeSlotSubject?.id || 'full'}`}
              slotContextPayload={{
                examId: activeSlotExam.id,
                ...(activeSlotSubject ? { examSubjectId: activeSlotSubject.id } : {}),
              }}
              defaultTitlePrefix={`${activeSlotExam.name} — ${
                activeSlotSubject ? activeSlotSubject.name : 'Full-Length'
              }`}
              defaultSectionName={
                activeSlotSubject ? activeSlotSubject.name : 'General'
              }
              defaultDuration={
                Number(activeSlotExam.pattern_json?.duration_minutes) || 60
              }
              defaultPositiveMarks={
                Number(activeSlotExam.pattern_json?.positive_marks) || 1
              }
              defaultNegativeMarks={
                Number(activeSlotExam.pattern_json?.negative_marks ?? 0)
              }
              slotsByNumber={
                slotsIndex[activeSlotExam.id]?.[
                  activeSlotSubject ? activeSlotSubject.id : 'full'
                ] || {}
              }
              onSlotTestUpdated={handleCompetitiveSlotUpdated}
              onNotify={notify}
            />
          )}
        </div>
      )}

      {studioMode === 'classic' && (
        <>

      {/* Create / Edit Mock Test */}
      <form
        onSubmit={handleSaveTest}
        className="space-y-6 rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-[#0E1324]">
              {editingTestId ? 'Edit Mock Test' : 'Create Mock Test'}
            </h2>
            <p className="text-xs text-slate-500">
              Organized into Test Basics, Marking &amp; Cutoff, and Schedule Mode.
            </p>
          </div>
          {editingTestId && (
            <button
              type="button"
              onClick={resetTestForm}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-[#0E1324]"
            >
              <X className="h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        {/* Section 1: Test Basics */}
        <div className="space-y-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            1. Test Basics
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AdminField
              label="Mock Test Title"
              required
              className="sm:col-span-2"
              helper="Full name displayed to students in the test library."
            >
              <input
                type="text"
                required
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                placeholder="e.g. SSC CGL Full Mock #1"
                className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </AdminField>

            <AdminField
              label="Target Exam"
              required
              helper="Exam category where this test will be listed."
            >
              <select
                required
                value={testExamId}
                onChange={(e) => setTestExamId(e.target.value)}
                className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              >
                <option value="">Select Exam</option>
                {initialExams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </select>
            </AdminField>

            <AdminField
              label="Test Format"
              helper="Determines badge filter in the Mock Tests catalog."
            >
              <select
                value={testType}
                onChange={(e) => setTestType(e.target.value)}
                className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              >
                <option value="full_mock">Full-Length Mock</option>
                <option value="sectional">Sectional Test</option>
                <option value="pyq_mock">Previous Year (PYQ) Mock</option>
              </select>
            </AdminField>

            <AdminField
              label="Access Type"
              helper="Free tests are open to all signed-in aspirants."
            >
              <div className="grid grid-cols-2 gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-1">
                <button
                  type="button"
                  onClick={() => setTestIsFree(true)}
                  className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                    testIsFree
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 hover:text-[#0E1324]'
                  }`}
                >
                  Free Access
                </button>
                <button
                  type="button"
                  onClick={() => setTestIsFree(false)}
                  className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                    !testIsFree
                      ? 'bg-[#FF6B00] text-white'
                      : 'text-slate-600 hover:text-[#0E1324]'
                  }`}
                >
                  Paid Batch
                </button>
              </div>
            </AdminField>

            <AdminField
              label="Linked Paid Batch (Optional)"
              helper="Students enrolled in this batch or All-Access Pass unlock it."
            >
              <select
                value={testBatchId}
                onChange={(e) => setTestBatchId(e.target.value)}
                className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              >
                <option value="">No specific batch (Free / All-Access Pass)</option>
                {initialBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            </AdminField>

            <AdminField
              label="Exam Year (Optional)"
              helper="Helpful for Previous Year Paper mocks (e.g. 2024)."
            >
              <input
                type="number"
                value={testYear}
                onChange={(e) => setTestYear(e.target.value)}
                placeholder="e.g. 2024"
                className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </AdminField>

            <AdminField
              label="Exam Shift (Optional)"
              helper="Shift or Tier label (e.g. Tier-1 Shift 2)."
            >
              <input
                type="text"
                value={testShift}
                onChange={(e) => setTestShift(e.target.value)}
                placeholder="e.g. Shift 1"
                className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </AdminField>

            <AdminField
              label="Visibility Status"
              helper="Draft tests remain visible only inside Admin Panel."
            >
              <label className="flex h-[42px] cursor-pointer items-center gap-2.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-bold text-[#0E1324]">
                <input
                  type="checkbox"
                  checked={testIsPublished}
                  onChange={(e) => setTestIsPublished(e.target.checked)}
                  className="h-4 w-4 accent-[#FF6B00]"
                />
                <span>Publish Test Immediately</span>
              </label>
            </AdminField>
          </div>
        </div>

        {/* Section 2: Marking & Cutoff */}
        <div className="space-y-4 border-t border-slate-100 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              2. Marking Scheme &amp; Cutoff
            </p>
            {Number(totalMarks) > 0 && cutoffMarks !== '' && (
              <span className="rounded-md bg-[#FFF7ED] px-3 py-1 text-xs font-extrabold text-[#FF6B00]">
                Passing Benchmark: {cutoffMarks} / {totalMarks} (
                {Math.round((Number(cutoffMarks) / Number(totalMarks)) * 100)}%)
              </span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AdminField
              label="Test Duration"
              required
              helper="Total countdown minutes in CBT exam room."
            >
              <div className="flex items-center overflow-hidden rounded-md border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#FF6B00] focus-within:bg-white">
                <input
                  type="number"
                  required
                  min={1}
                  value={durationMin}
                  onChange={(e) => setDurationMin(e.target.value)}
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm font-bold text-[#0E1324] focus:outline-none"
                />
                <span className="border-l border-[#E2E8F0] bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-600">
                  Min
                </span>
              </div>
            </AdminField>

            <AdminField
              label="Total Marks (Optional)"
              helper="Used to calculate live passing cutoff percentage."
            >
              <div className="flex items-center overflow-hidden rounded-md border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#FF6B00] focus-within:bg-white">
                <input
                  type="number"
                  step="0.5"
                  min={1}
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(e.target.value)}
                  placeholder="e.g. 50"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#0E1324] focus:outline-none"
                />
                <span className="border-l border-[#E2E8F0] bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-600">
                  Marks
                </span>
              </div>
            </AdminField>

            <AdminField
              label="Marks per Correct Answer"
              required
              helper="Marks awarded for every correct response."
            >
              <div className="flex items-center overflow-hidden rounded-md border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#FF6B00] focus-within:bg-white">
                <input
                  type="number"
                  step="0.25"
                  min={0.25}
                  required
                  value={posMarks}
                  onChange={(e) => setPosMarks(e.target.value)}
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm font-bold text-[#0E1324] focus:outline-none"
                />
                <span className="border-l border-[#E2E8F0] bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-600">
                  Marks
                </span>
              </div>
            </AdminField>

            <AdminField
              label="Passing / Cutoff Marks"
              helper="Target score benchmark shown on result card."
            >
              <div className="flex items-center overflow-hidden rounded-md border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#FF6B00] focus-within:bg-white">
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={cutoffMarks}
                  onChange={(e) => setCutoffMarks(e.target.value)}
                  placeholder="e.g. 34"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#0E1324] focus:outline-none"
                />
                <span className="border-l border-[#E2E8F0] bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-600">
                  Marks
                </span>
              </div>
            </AdminField>

            <AdminField
              label="Negative Marking Penalty"
              required
              className="sm:col-span-2 lg:col-span-4"
              helper="Pick a standard deduction preset or enter custom marks deducted per wrong answer."
            >
              <div className="flex flex-wrap items-center gap-2">
                {NEGATIVE_MARK_PRESETS.map((preset) => {
                  const active = Number(negMarks) === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setNegMarks(preset)}
                      className={`rounded-md border px-3.5 py-2 text-xs font-bold transition-colors ${
                        active
                          ? 'border-[#FF6B00] bg-[#FFF7ED] text-[#FF6B00]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {preset === 0 ? '0 (No Negative)' : `-${preset} Marks`}
                    </button>
                  );
                })}
                <div className="flex w-40 items-center overflow-hidden rounded-md border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#FF6B00] focus-within:bg-white">
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    required
                    value={negMarks}
                    onChange={(e) => setNegMarks(e.target.value)}
                    className="w-full bg-transparent px-3 py-2 text-sm font-bold text-[#0E1324] focus:outline-none"
                  />
                  <span className="border-l border-[#E2E8F0] bg-slate-100 px-2.5 py-2 text-xs font-bold text-slate-600">
                    Marks
                  </span>
                </div>
              </div>
            </AdminField>
          </div>
        </div>

        {/* Section 3: Schedule Mode */}
        <div className="space-y-4 border-t border-slate-100 pt-5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            3. Schedule Mode
          </p>

          <AdminField
            label="Test Mode"
            helper="Regular mocks are always open; Live Mocks unlock inside a time window; Daily Quizzes appear on the Daily Quiz hub."
          >
            <div className="grid gap-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-1 sm:grid-cols-3">
              {[
                { key: 'regular', label: 'Regular Mock' },
                { key: 'live', label: 'Live All-India Mock' },
                { key: 'daily', label: 'Daily Free Quiz' },
              ].map((mode) => (
                <button
                  key={mode.key}
                  type="button"
                  onClick={() => setScheduleMode(mode.key)}
                  className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                    scheduleMode === mode.key
                      ? mode.key === 'live'
                        ? 'bg-emerald-600 text-white'
                        : mode.key === 'daily'
                        ? 'bg-[#FF6B00] text-white'
                        : 'bg-[#0E1324] text-white'
                      : 'text-slate-600 hover:text-[#0E1324]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </AdminField>

          {testIsLive && (
            <div className="grid gap-4 rounded-md border border-emerald-200 bg-emerald-50/70 p-4 sm:grid-cols-2">
              <AdminField
                label="Live Window Start Time"
                helper="Students see a countdown until this exact time."
              >
                <input
                  type="datetime-local"
                  value={liveStartsAt}
                  onChange={(e) => setLiveStartsAt(e.target.value)}
                  className="w-full rounded-md border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:outline-none"
                />
              </AdminField>
              <AdminField
                label="Live Window End Time"
                helper="After closing, test moves to Completed Live Tests."
              >
                <input
                  type="datetime-local"
                  value={liveEndsAt}
                  onChange={(e) => setLiveEndsAt(e.target.value)}
                  className="w-full rounded-md border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:outline-none"
                />
              </AdminField>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={savingTest}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#FF6B00] px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#EA580C] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>
            {savingTest
              ? 'Saving Mock Test...'
              : editingTestId
                ? 'Save Mock Test Changes'
                : 'Create Mock Test'}
          </span>
        </button>
      </form>

      {/* Bulk Excel / CSV / JSON Uploader */}
      <div className="space-y-4 rounded-lg border border-blue-200 bg-[#F3F8FF] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0E1324]">
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              <span>Bulk Upload Questions (Excel / CSV / JSON)</span>
            </h2>
            <p className="text-xs text-slate-600">
              Import `.xlsx`, `.csv`, or `.json` files with bilingual columns (
              <code>A/B/C/D</code> or <code>0..3</code> correct_option).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={downloadSampleCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Sample CSV Template</span>
            </button>
            <button
              type="button"
              onClick={downloadSampleJson}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
            >
              <FileJson className="h-3.5 w-3.5" />
              <span>Download Sample JSON</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={bulkTestId}
            onChange={(e) => setBulkTestId(e.target.value)}
            className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-[#0E1324]"
          >
            <option value="">Select Target Mock Test</option>
            {tests.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#0E1324] px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
            <Upload className="h-4 w-4" />
            <span>
              {bulkBusy
                ? 'Processing...'
                : 'Select .xlsx / .csv / .json File'}
            </span>
            <input
              type="file"
              accept=".json,.csv,.xlsx,.xls,application/json,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              disabled={bulkBusy}
              onChange={handleBulkFileSelect}
              className="hidden"
            />
          </label>
        </div>

        {bulkPreviewRows.length > 0 && (
          <div className="space-y-3 rounded-md border border-emerald-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-emerald-700">
                  Ready to upload {bulkPreviewRows.length} questions
                </p>
                <p className="text-xs text-slate-500">
                  Source file: {bulkFileName}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => {
                    setBulkPreviewRows([]);
                    setBulkFileName('');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0E1324] disabled:opacity-50"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>
                <button
                  type="button"
                  disabled={bulkBusy || !bulkTestId}
                  onClick={handleConfirmBulkUpload}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    {bulkBusy
                      ? 'Uploading...'
                      : `Upload ${bulkPreviewRows.length} Questions`}
                  </span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5 border-t border-slate-100 pt-2.5 text-xs text-slate-700">
              {bulkPreviewRows.slice(0, 3).map((row, idx) => (
                <div key={idx} className="truncate">
                  <span className="font-semibold text-[#FF6B00]">
                    Q{idx + 1} [{row.section_name}]:
                  </span>{' '}
                  {row.question_en}
                </div>
              ))}
              {bulkPreviewRows.length > 3 && (
                <p className="text-[11px] text-slate-500">
                  +{bulkPreviewRows.length - 3} more questions ready...
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Individual Bilingual Question */}
      <form
        onSubmit={handleSaveQuestion}
        className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#0E1324]">
            {editingQuestionId
              ? 'Edit Bilingual Question'
              : 'Add Single Bilingual Question'}
          </h2>
          <div className="flex items-center gap-2">
            {qTestId && (
              <button
                type="button"
                onClick={() => loadQuestionsForTest(qTestId)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
              >
                <ListChecks className="h-3.5 w-3.5 text-[#FF6B00]" />
                <span>
                  {loadingQuestions ? 'Loading...' : 'View / Edit Existing Qs'}
                </span>
              </button>
            )}
            {editingQuestionId && (
              <button
                type="button"
                onClick={resetQuestionForm}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0E1324]"
              >
                <X className="h-3.5 w-3.5" /> Cancel Edit
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AdminField label="Target Mock Test" required>
            <select
              required
              value={qTestId}
              onChange={(e) => setQTestId(e.target.value)}
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            >
              <option value="">Select Mock Test</option>
              {tests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </AdminField>

          <AdminField label="Section Name" required>
            <input
              type="text"
              required
              value={qSection}
              onChange={(e) => setQSection(e.target.value)}
              placeholder="e.g. Quantitative Aptitude"
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>

          <AdminField label="Question Order" required>
            <input
              type="number"
              required
              min={1}
              value={qOrder}
              onChange={(e) => setQOrder(e.target.value)}
              placeholder="1"
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>

          <AdminField label="Chapter Name (Optional)">
            <input
              type="text"
              value={qChapter}
              onChange={(e) => setQChapter(e.target.value)}
              placeholder="e.g. Percentage"
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>

          <AdminField label="Topic Name (Optional)">
            <input
              type="text"
              value={qTopic}
              onChange={(e) => setQTopic(e.target.value)}
              placeholder="e.g. Profit & Loss Basics"
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>

          <AdminField label="Video Solution URL (Optional)">
            <input
              type="url"
              value={qVideoUrl}
              onChange={(e) => setQVideoUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <AdminField label="Question Text (English)" required>
            <textarea
              required
              rows={3}
              value={qEn}
              onChange={(e) => setQEn(e.target.value)}
              placeholder="Enter full question statement in English..."
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>
          <AdminField label="Question Text (Hindi Translation - Optional)">
            <textarea
              rows={3}
              value={qHi}
              onChange={(e) => setQHi(e.target.value)}
              placeholder="Enter Hindi translation of this question (optional)..."
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-[#0E1324]">
              Options (English)
            </p>
            {optsEn.map((val, i) => (
              <input
                key={i}
                type="text"
                required
                value={val}
                onChange={(e) => {
                  const next = [...optsEn];
                  next[i] = e.target.value;
                  setOptsEn(next);
                }}
                placeholder={`Option ${String.fromCharCode(65 + i)} (English)`}
                className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-[#0E1324]">
              Options (Hindi Translation - Optional)
            </p>
            {optsHi.map((val, i) => (
              <input
                key={i}
                type="text"
                value={val}
                onChange={(e) => {
                  const next = [...optsHi];
                  next[i] = e.target.value;
                  setOptsHi(next);
                }}
                placeholder={`Option ${String.fromCharCode(65 + i)} (Hindi - Optional)`}
                className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <AdminField label="Correct Option" required>
            <select
              value={qCorrect}
              onChange={(e) => setQCorrect(Number(e.target.value))}
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            >
              <option value={0}>Correct Answer: Option A</option>
              <option value={1}>Correct Answer: Option B</option>
              <option value={2}>Correct Answer: Option C</option>
              <option value={3}>Correct Answer: Option D</option>
            </select>
          </AdminField>

          <AdminField label="Question Diagram URL (Optional)">
            <input
              type="url"
              value={qImageUrl}
              onChange={(e) => setQImageUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <AdminField label="Solution Explanation (English)">
            <textarea
              rows={2}
              value={expEn}
              onChange={(e) => setExpEn(e.target.value)}
              placeholder="Step-by-step explanation in English..."
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>
          <AdminField label="Solution Explanation (Hindi - Optional)">
            <textarea
              rows={2}
              value={expHi}
              onChange={(e) => setExpHi(e.target.value)}
              placeholder="Optional Hindi explanation..."
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>
        </div>

        <button
          type="submit"
          disabled={savingQ}
          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>
            {savingQ
              ? 'Saving Question...'
              : editingQuestionId
                ? 'Update Question'
                : 'Add Question'}
          </span>
        </button>
      </form>

      {/* Loaded Questions Bank for Editing/Deleting */}
      {loadedQuestionsTestId && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-bold text-[#0E1324]">
              Questions in Selected Test ({loadedQuestions.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setLoadedQuestionsTestId('');
                setLoadedQuestions([]);
              }}
              className="text-xs font-semibold text-slate-500 hover:text-[#0E1324]"
            >
              Close List
            </button>
          </div>
          {loadedQuestions.length === 0 ? (
            <p className="p-5 text-xs text-slate-500">
              No questions found in this mock test yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {loadedQuestions.map((q) => (
                <div
                  key={q.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded bg-[#FFF3EB] px-2 py-0.5 font-bold text-[#FF6B00]">
                        Q{q.question_order}
                      </span>
                      <span className="font-semibold text-[#0E1324]">
                        {q.section_name}
                      </span>
                      {q.chapter_name && (
                        <span className="text-slate-500">
                          • {q.chapter_name}
                        </span>
                      )}
                      <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                        Ans: {String.fromCharCode(65 + Number(q.correct_option))}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-slate-600">
                      {q.question_en}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEditQuestion(q)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Existing Mock Tests List */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-bold text-[#0E1324]">
            Existing Mock Tests ({tests.length})
          </h2>
        </div>
        <div className="divide-y divide-slate-100">
          {tests
            .slice(
              (Math.min(testsPage, Math.max(1, Math.ceil(tests.length / MOCKS_PAGE_SIZE))) - 1) * MOCKS_PAGE_SIZE,
              Math.min(testsPage, Math.max(1, Math.ceil(tests.length / MOCKS_PAGE_SIZE))) * MOCKS_PAGE_SIZE
            )
            .map((test) => (
            <div
              key={test.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-[#0E1324]">{test.title}</p>
                  {test.is_live && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      <Radio className="h-3 w-3" /> LIVE
                    </span>
                  )}
                  {test.is_daily_quiz && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                      <Sparkles className="h-3 w-3" /> DAILY QUIZ
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                  <span className="rounded-md bg-[#F3F8FF] px-2 py-0.5 text-[#0E1324]">
                    {test.exams?.name ?? 'General Exam'}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 uppercase text-slate-700">
                    {String(test.test_type || 'full_mock').replace('_', ' ')}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
                    {test.duration_minutes} Min
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
                    +{test.positive_marks ?? 1} / -{test.negative_marks ?? 0}{' '}
                    Marks
                  </span>
                  {test.cutoff_marks !== null &&
                    test.cutoff_marks !== undefined && (
                      <span className="rounded-md bg-orange-50 px-2 py-0.5 text-[#FF6B00]">
                        Cutoff: {test.cutoff_marks}
                        {test.total_marks ? ` / ${test.total_marks}` : ' Marks'}
                      </span>
                    )}
                  <span
                    className={`rounded-md px-2 py-0.5 ${
                      test.is_free
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {test.is_free ? 'Free' : 'Paid'}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => loadQuestionsForTest(test.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
                >
                  <ListChecks className="h-3.5 w-3.5 text-[#FF6B00]" />
                  <span>Questions</span>
                </button>
                <button
                  type="button"
                  onClick={() => startEditTest(test)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleTogglePublish(test)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold ${
                    test.is_published
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {test.is_published ? 'Published' : 'Draft'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteTest(test)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-slate-200 p-3">
          <AdminPaginationBar
            page={testsPage}
            totalPages={Math.max(1, Math.ceil(tests.length / MOCKS_PAGE_SIZE))}
            totalCount={tests.length}
            pageSize={MOCKS_PAGE_SIZE}
            label="mock tests"
            onPageChange={setTestsPage}
          />
        </div>
      </div>
        </>
      )}
    </div>
  );
}
