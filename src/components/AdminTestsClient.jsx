'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Download,
  Edit3,
  FileJson,
  FolderPlus,
  Plus,
  Radio,
  Sparkles,
  Upload,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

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
    question_hi:
      'यदि किसी संख्या का 25% मान 75 है, तो उस संख्या का 40% क्या होगा?',
    options_en: ['100', '120', '140', '150'],
    options_hi: ['100', '120', '140', '150'],
    correct_option: 1,
    explanation_en: 'Number = 75 * 4 = 300. 40% of 300 = 120.',
    explanation_hi: 'संख्या = 75 * 4 = 300। 300 का 40% = 120।',
    image_url: '',
    video_solution_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  },
];

function toSlug(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function AdminTestsClient({
  initialCategories,
  initialExams,
  initialBatches,
  initialTests,
}) {
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories);
  const [exams, setExams] = useState(initialExams);
  const [tests, setTests] = useState(initialTests);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Category Form
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catOrder, setCatOrder] = useState(1);

  // Exam Form
  const [examCatId, setExamCatId] = useState(initialCategories[0]?.id ?? '');
  const [examName, setExamName] = useState('');
  const [examSlug, setExamSlug] = useState('');
  const [examDesc, setExamDesc] = useState('');

  // Mock Test Form
  const [editingTestId, setEditingTestId] = useState(null);
  const [testExamId, setTestExamId] = useState(initialExams[0]?.id ?? '');
  const [testBatchId, setTestBatchId] = useState('');
  const [testTitle, setTestTitle] = useState('');
  const [testType, setTestType] = useState('full_mock');
  const [durationMin, setDurationMin] = useState(60);
  const [posMarks, setPosMarks] = useState(2);
  const [negMarks, setNegMarks] = useState(0.5);
  const [cutoffMarks, setCutoffMarks] = useState('');
  const [testYear, setTestYear] = useState('');
  const [testShift, setTestShift] = useState('');
  const [testIsFree, setTestIsFree] = useState(true);
  const [testIsPublished, setTestIsPublished] = useState(true);
  const [testIsLive, setTestIsLive] = useState(false);
  const [liveStartsAt, setLiveStartsAt] = useState('');
  const [liveEndsAt, setLiveEndsAt] = useState('');
  const [testIsDailyQuiz, setTestIsDailyQuiz] = useState(false);

  // Question Form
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

  // Bulk JSON Upload
  const [bulkTestId, setBulkTestId] = useState(initialTests[0]?.id ?? '');
  const [bulkBusy, setBulkBusy] = useState(false);

  function notify(msg, isError = false) {
    if (isError) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  }

  async function handleCreateCategory(e) {
    e.preventDefault();
    const supabase = createClient();
    const slug = catSlug.trim() || toSlug(catName);
    const { data, error } = await supabase
      .from('exam_categories')
      .insert({
        name: catName.trim(),
        slug,
        display_order: Number(catOrder) || 1,
      })
      .select()
      .single();

    if (error) {
      notify(error.message, true);
      return;
    }

    setCategories((prev) => [...prev, data]);
    if (!examCatId) setExamCatId(data.id);
    setCatName('');
    setCatSlug('');
    notify(`Created exam category "${data.name}".`);
    router.refresh();
  }

  async function handleCreateExam(e) {
    e.preventDefault();
    const supabase = createClient();
    const slug = examSlug.trim() || toSlug(examName);
    const { data, error } = await supabase
      .from('exams')
      .insert({
        category_id: examCatId,
        name: examName.trim(),
        slug,
        description: examDesc.trim() || null,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      notify(error.message, true);
      return;
    }

    setExams((prev) => [...prev, data]);
    if (!testExamId) setTestExamId(data.id);
    setExamName('');
    setExamSlug('');
    setExamDesc('');
    notify(`Created exam "${data.name}".`);
    router.refresh();
  }

  function resetTestForm() {
    setEditingTestId(null);
    setTestBatchId('');
    setTestTitle('');
    setTestType('full_mock');
    setDurationMin(60);
    setPosMarks(2);
    setNegMarks(0.5);
    setCutoffMarks('');
    setTestYear('');
    setTestShift('');
    setTestIsFree(true);
    setTestIsPublished(true);
    setTestIsLive(false);
    setLiveStartsAt('');
    setLiveEndsAt('');
    setTestIsDailyQuiz(false);
  }

  function startEditTest(test) {
    setEditingTestId(test.id);
    setTestExamId(test.exam_id || '');
    setTestBatchId(test.batch_id || '');
    setTestTitle(test.title || '');
    setTestType(test.test_type || 'full_mock');
    setDurationMin(test.duration_minutes ?? 60);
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
    setTestIsLive(Boolean(test.is_live));
    setLiveStartsAt(toDatetimeLocalValue(test.live_starts_at));
    setLiveEndsAt(toDatetimeLocalValue(test.live_ends_at));
    setTestIsDailyQuiz(Boolean(test.is_daily_quiz));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSaveTest(e) {
    e.preventDefault();
    const supabase = createClient();
    const payload = {
      exam_id: testExamId || null,
      batch_id: testBatchId || null,
      title: testTitle.trim(),
      test_type: testType,
      duration_minutes: Number(durationMin) || 60,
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

    if (editingTestId) {
      const { data, error } = await supabase
        .from('mock_tests')
        .update(payload)
        .eq('id', editingTestId)
        .select('*, exams(name)')
        .single();

      if (error) {
        notify(error.message, true);
        return;
      }

      setTests((prev) =>
        prev.map((t) => (t.id === editingTestId ? data : t))
      );
      resetTestForm();
      notify(`Updated mock test "${data.title}".`);
      router.refresh();
      return;
    }

    const { data, error } = await supabase
      .from('mock_tests')
      .insert(payload)
      .select('*, exams(name)')
      .single();

    if (error) {
      notify(error.message, true);
      return;
    }

    setTests((prev) => [data, ...prev]);
    if (!qTestId) setQTestId(data.id);
    if (!bulkTestId) setBulkTestId(data.id);
    resetTestForm();
    notify(`Created mock test "${data.title}".`);
    router.refresh();
  }

  async function handleTogglePublish(test) {
    const supabase = createClient();
    const { error } = await supabase
      .from('mock_tests')
      .update({ is_published: !test.is_published })
      .eq('id', test.id);

    if (error) {
      notify(error.message, true);
      return;
    }

    setTests((prev) =>
      prev.map((t) =>
        t.id === test.id ? { ...t, is_published: !t.is_published } : t
      )
    );
    notify(
      `${test.title} is now ${!test.is_published ? 'published' : 'unpublished'}.`
    );
  }

  async function handleAddQuestion(e) {
    e.preventDefault();
    if (!qTestId) {
      notify('Please select a target Mock Test first.', true);
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.from('questions').insert({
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
    });

    if (error) {
      notify(error.message, true);
      return;
    }

    setQOrder((prev) => Number(prev) + 1);
    setQChapter('');
    setQTopic('');
    setQEn('');
    setQHi('');
    setOptsEn(['', '', '', '']);
    setOptsHi(['', '', '', '']);
    setExpEn('');
    setExpHi('');
    setQImageUrl('');
    setQVideoUrl('');
    notify('Added bilingual question successfully.');
  }

  function downloadSampleJson() {
    const blob = new Blob(
      [JSON.stringify(SAMPLE_QUESTIONS_TEMPLATE, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'null-mock-questions-template.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleBulkJsonUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!bulkTestId) {
      notify('Select a Mock Test for bulk upload first.', true);
      e.target.value = '';
      return;
    }

    setBulkBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        notify('JSON must be a non-empty array of questions.', true);
        return;
      }

      const rows = parsed.map((q, idx) => {
        if (
          !q.question_en ||
          !Array.isArray(q.options_en) ||
          q.options_en.length !== 4 ||
          typeof q.correct_option !== 'number' ||
          q.correct_option < 0 ||
          q.correct_option > 3
        ) {
          throw new Error(
            `Invalid question at index ${idx}: needs question_en, 4 options_en, and correct_option (0..3).`
          );
        }

        return {
          test_id: bulkTestId,
          section_name: q.section_name || 'General',
          chapter_name: q.chapter_name ? String(q.chapter_name) : null,
          topic_name: q.topic_name ? String(q.topic_name) : null,
          question_order: Number(q.question_order ?? idx + 1),
          question_en: String(q.question_en),
          question_hi: q.question_hi ? String(q.question_hi) : null,
          options_en: q.options_en.map(String),
          options_hi:
            Array.isArray(q.options_hi) && q.options_hi.length === 4
              ? q.options_hi.map(String)
              : null,
          correct_option: q.correct_option,
          explanation_en: q.explanation_en ? String(q.explanation_en) : null,
          explanation_hi: q.explanation_hi ? String(q.explanation_hi) : null,
          image_url: q.image_url ? String(q.image_url) : null,
          video_solution_url: q.video_solution_url
            ? String(q.video_solution_url)
            : null,
        };
      });

      const supabase = createClient();
      const { error } = await supabase.from('questions').insert(rows);
      if (error) {
        notify(error.message, true);
        return;
      }

      notify(`Bulk uploaded ${rows.length} questions successfully.`);
    } catch (err) {
      notify(err.message || 'Failed to parse or upload JSON file.', true);
    } finally {
      setBulkBusy(false);
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Exams, Mock Tests &amp; Bilingual Questions
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Set up exam hierarchy, publish tests, and add or bulk-upload JSON
          question sets.
        </p>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Categories & Exams */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleCreateCategory}
          className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
        >
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <FolderPlus className="h-4 w-4 text-indigo-400" /> Create Exam
            Category
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="SSC & Railways"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white sm:col-span-2"
            />
            <input
              type="number"
              value={catOrder}
              onChange={(e) => setCatOrder(e.target.value)}
              placeholder="Order"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <input
            type="text"
            value={catSlug}
            onChange={(e) => setCatSlug(e.target.value)}
            placeholder="slug (optional, auto-generated)"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" /> Save Category
          </button>
        </form>

        <form
          onSubmit={handleCreateExam}
          className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
        >
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <FolderPlus className="h-4 w-4 text-cyan-400" /> Create Exam
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              required
              value={examCatId}
              onChange={(e) => setExamCatId(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              placeholder="SSC CGL Tier-1"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={examSlug}
              onChange={(e) => setExamSlug(e.target.value)}
              placeholder="slug (optional)"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              value={examDesc}
              onChange={(e) => setExamDesc(e.target.value)}
              placeholder="Short description"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" /> Save Exam
          </button>
        </form>
      </div>

      {/* Create / Edit Mock Test */}
      <form
        onSubmit={handleSaveTest}
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-white">
            {editingTestId ? 'Edit Mock Test' : 'Create Mock Test'}
          </h2>
          {editingTestId && (
            <button
              type="button"
              onClick={resetTestForm}
              className="text-xs font-medium text-slate-400 hover:text-white"
            >
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            required
            value={testExamId}
            onChange={(e) => setTestExamId(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="">Select Exam</option>
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>

          <select
            value={testBatchId}
            onChange={(e) => setTestBatchId(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="">No specific batch (Free / Pass)</option>
            {initialBatches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            value={testTitle}
            onChange={(e) => setTestTitle(e.target.value)}
            placeholder="Test Title (e.g. SSC CGL Full Mock #1)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white sm:col-span-2"
          />

          <select
            value={testType}
            onChange={(e) => setTestType(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="full_mock">Full Mock</option>
            <option value="sectional">Sectional</option>
            <option value="pyq_mock">PYQ Mock</option>
          </select>

          <input
            type="number"
            required
            value={durationMin}
            onChange={(e) => setDurationMin(e.target.value)}
            placeholder="Duration (mins)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <input
            type="number"
            step="0.25"
            required
            value={posMarks}
            onChange={(e) => setPosMarks(e.target.value)}
            placeholder="Positive Marks"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <input
            type="number"
            step="0.05"
            required
            value={negMarks}
            onChange={(e) => setNegMarks(e.target.value)}
            placeholder="Negative Marks"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <input
            type="number"
            value={testYear}
            onChange={(e) => setTestYear(e.target.value)}
            placeholder="Year (optional, e.g. 2024)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <input
            type="text"
            value={testShift}
            onChange={(e) => setTestShift(e.target.value)}
            placeholder="Shift (optional, e.g. Shift 1)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <input
            type="number"
            step="0.5"
            value={cutoffMarks}
            onChange={(e) => setCutoffMarks(e.target.value)}
            placeholder="Expected Cutoff Marks (optional)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={testIsFree}
              onChange={(e) => setTestIsFree(e.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
            Free Test
          </label>

          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={testIsPublished}
              onChange={(e) => setTestIsPublished(e.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
            Publish Immediately
          </label>

          <label className="flex items-center gap-2 text-sm text-emerald-300">
            <input
              type="checkbox"
              checked={testIsLive}
              onChange={(e) => setTestIsLive(e.target.checked)}
              className="h-4 w-4 accent-emerald-500"
            />
            Live All-India Test
          </label>

          <label className="flex items-center gap-2 text-sm text-amber-300">
            <input
              type="checkbox"
              checked={testIsDailyQuiz}
              onChange={(e) => setTestIsDailyQuiz(e.target.checked)}
              className="h-4 w-4 accent-amber-500"
            />
            Daily Free Quiz
          </label>
        </div>

        {testIsLive && (
          <div className="grid gap-3 rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-emerald-300">
                Live Start Time (`live_starts_at`)
              </label>
              <input
                type="datetime-local"
                value={liveStartsAt}
                onChange={(e) => setLiveStartsAt(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-emerald-300">
                Live End Time (`live_ends_at`)
              </label>
              <input
                type="datetime-local"
                value={liveEndsAt}
                onChange={(e) => setLiveEndsAt(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />{' '}
          {editingTestId ? 'Save Test Changes' : 'Create Mock Test'}
        </button>
      </form>

      {/* Bulk JSON Uploader */}
      <div className="space-y-4 rounded-2xl border border-indigo-500/40 bg-indigo-950/20 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <FileJson className="h-4 w-4 text-indigo-400" /> Bulk Upload
              Questions (JSON)
            </h2>
            <p className="text-xs text-slate-400">
              Upload a `.json` array of bilingual questions directly into a mock
              test.
            </p>
          </div>

          <button
            type="button"
            onClick={downloadSampleJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-indigo-500"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Sample JSON</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={bulkTestId}
            onChange={(e) => setBulkTestId(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="">Select Target Mock Test</option>
            {tests.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500">
            <Upload className="h-4 w-4" />
            <span>{bulkBusy ? 'Uploading...' : 'Select JSON File'}</span>
            <input
              type="file"
              accept=".json,application/json"
              disabled={bulkBusy}
              onChange={handleBulkJsonUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Add Individual Bilingual Question */}
      <form
        onSubmit={handleAddQuestion}
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
      >
        <h2 className="text-base font-bold text-white">
          Add Single Bilingual Question
        </h2>

        <div className="grid gap-3 sm:grid-cols-3">
          <select
            required
            value={qTestId}
            onChange={(e) => setQTestId(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="">Select Mock Test</option>
            {tests.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            value={qSection}
            onChange={(e) => setQSection(e.target.value)}
            placeholder="Section Name"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <input
            type="number"
            required
            value={qOrder}
            onChange={(e) => setQOrder(e.target.value)}
            placeholder="Question Order"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <input
            type="text"
            value={qChapter}
            onChange={(e) => setQChapter(e.target.value)}
            placeholder="Chapter Name (optional)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <input
            type="text"
            value={qTopic}
            onChange={(e) => setQTopic(e.target.value)}
            placeholder="Topic Name (optional)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <input
            type="url"
            value={qVideoUrl}
            onChange={(e) => setQVideoUrl(e.target.value)}
            placeholder="YouTube Video Solution URL (optional)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <textarea
            required
            rows={3}
            value={qEn}
            onChange={(e) => setQEn(e.target.value)}
            placeholder="Question (English)"
            className="rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white"
          />
          <textarea
            rows={3}
            value={qHi}
            onChange={(e) => setQHi(e.target.value)}
            placeholder="प्रश्न (हिन्दी - optional)"
            className="rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-400">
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
                placeholder={`Option ${String.fromCharCode(65 + i)} (EN)`}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-400">
              Options (हिन्दी - optional)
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
                placeholder={`विकल्प ${String.fromCharCode(65 + i)} (HI)`}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <select
            value={qCorrect}
            onChange={(e) => setQCorrect(Number(e.target.value))}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value={0}>Correct Option: A (0)</option>
            <option value={1}>Correct Option: B (1)</option>
            <option value={2}>Correct Option: C (2)</option>
            <option value={3}>Correct Option: D (3)</option>
          </select>

          <input
            type="url"
            value={qImageUrl}
            onChange={(e) => setQImageUrl(e.target.value)}
            placeholder="Image URL (optional)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <textarea
            rows={2}
            value={expEn}
            onChange={(e) => setExpEn(e.target.value)}
            placeholder="Explanation (English)"
            className="rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white"
          />
          <textarea
            rows={2}
            value={expHi}
            onChange={(e) => setExpHi(e.target.value)}
            placeholder="व्याख्या (हिन्दी - optional)"
            className="rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white"
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
        >
          <Plus className="h-4 w-4" /> Add Question
        </button>
      </form>

      {/* Existing Mock Tests List */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
        <div className="border-b border-slate-800 px-5 py-3">
          <h2 className="text-sm font-bold text-white">
            Existing Mock Tests ({tests.length})
          </h2>
        </div>
        <div className="divide-y divide-slate-800">
          {tests.map((test) => (
            <div
              key={test.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-white">{test.title}</p>
                  {test.is_live && (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      <Radio className="h-3 w-3" /> LIVE
                    </span>
                  )}
                  {test.is_daily_quiz && (
                    <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                      <Sparkles className="h-3 w-3" /> DAILY QUIZ
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">
                  {test.exams?.name ?? 'Exam'} • {test.test_type} •{' '}
                  {test.duration_minutes}m •{' '}
                  {test.is_free ? 'Free' : 'Paid'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEditTest(test)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-indigo-500"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleTogglePublish(test)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    test.is_published
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {test.is_published ? 'Published' : 'Draft'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
