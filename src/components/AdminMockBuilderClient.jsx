'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Layers,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import AdminField from '@/components/AdminField';

export default function AdminMockBuilderClient({
  exams = [],
  batches = [],
  subjects = [],
  topics = [],
}) {
  const [step, setStep] = useState(1);

  // Step 1: Basics
  const [title, setTitle] = useState('');
  const [examId, setExamId] = useState(exams[0]?.id || '');
  const [testType, setTestType] = useState('full_mock');
  const [subjectName, setSubjectName] = useState('');
  const [topicName, setTopicName] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [posMarks, setPosMarks] = useState(2);
  const [negMarks, setNegMarks] = useState(0.5);
  const [cutoffMarks, setCutoffMarks] = useState('');
  const [isFree, setIsFree] = useState(true);
  const [batchId, setBatchId] = useState('');

  // Step 2: Rules
  const [sectionalTiming, setSectionalTiming] = useState(false);
  const [sectionalLocking, setSectionalLocking] = useState(false);
  const [sectionDurations, setSectionDurations] = useState({});
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(false);

  // Step 3: Question Picker (#17 Multi-Exam Pool)
  const [pickMode, setPickMode] = useState('auto'); // auto | manual
  const [filterExamId, setFilterExamId] = useState(exams[0]?.id || 'all');
  const [filterSubject, setFilterSubject] = useState('all');
  const [filterTopic, setFilterTopic] = useState('all');
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [searchQ, setSearchQ] = useState('');
  const [autoCount, setAutoCount] = useState(25);

  const [poolQuestions, setPoolQuestions] = useState([]);
  const [availableCount, setAvailableCount] = useState(0);
  const [loadingPool, setLoadingPool] = useState(false);
  const [manualPicked, setManualPicked] = useState([]);

  // Step 4: Preview & Publish
  const [showCbtPreview, setShowCbtPreview] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedResult, setPublishedResult] = useState(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function inspectPool() {
      setLoadingPool(true);
      try {
        const params = new URLSearchParams({
          examId: filterExamId,
          subject: filterSubject,
          topic: filterTopic,
          difficulty: filterDifficulty,
          q: searchQ,
          limit: '80',
        });
        const res = await fetch(`/api/admin/mocks/builder?${params.toString()}`);
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled) {
          setPoolQuestions(data.questions ?? []);
          setAvailableCount(data.availableCount ?? 0);
        }
      } finally {
        if (!cancelled) setLoadingPool(false);
      }
    }
    inspectPool();
    return () => {
      cancelled = true;
    };
  }, [filterExamId, filterSubject, filterTopic, filterDifficulty, searchQ]);

  const manualPickedIds = useMemo(
    () => new Set(manualPicked.map((q) => q.id)),
    [manualPicked]
  );

  const previewQuestions = useMemo(() => {
    if (pickMode === 'manual') return manualPicked;
    return poolQuestions.slice(0, Math.min(autoCount, poolQuestions.length));
  }, [pickMode, manualPicked, poolQuestions, autoCount]);

  const distinctPickedSections = useMemo(() => {
    const set = new Set(
      previewQuestions.map((q) => q.section_name || 'General')
    );
    return Array.from(set);
  }, [previewQuestions]);

  function toggleManualQuestion(q) {
    if (manualPickedIds.has(q.id)) {
      setManualPicked((prev) => prev.filter((item) => item.id !== q.id));
    } else {
      setManualPicked((prev) => [...prev, q]);
    }
  }

  const effectiveCount =
    pickMode === 'manual'
      ? manualPicked.length
      : Math.min(autoCount, availableCount);

  const validationErrors = [];
  if (!title.trim()) validationErrors.push('Mock test title is missing.');
  if (Number(durationMinutes) < 1)
    validationErrors.push('Duration must be at least 1 minute.');
  if (effectiveCount < 1)
    validationErrors.push('Select or auto-pick at least 1 question.');

  async function handlePublishMock() {
    if (validationErrors.length > 0) {
      setErrorMsg(validationErrors[0]);
      return;
    }
    setPublishing(true);
    setErrorMsg('');

    try {
      const payload = {
        basics: {
          title: title.trim(),
          exam_id: examId || null,
          batch_id: batchId || null,
          test_type: testType,
          subject_name: subjectName.trim() || null,
          topic_name: topicName.trim() || null,
          duration_minutes: Number(durationMinutes) || 60,
          total_marks: effectiveCount * (Number(posMarks) || 1),
          positive_marks: Number(posMarks) || 1,
          negative_marks: Number(negMarks) || 0,
          cutoff_marks: cutoffMarks !== '' ? Number(cutoffMarks) : null,
          is_free: isFree,
          is_published: true,
        },
        rules: {
          sectional_timing_enabled: sectionalTiming,
          sectional_locking_enabled: sectionalLocking,
          section_durations: sectionDurations,
          shuffle_questions: shuffleQuestions,
          shuffle_options: shuffleOptions,
        },
        pickMode,
        questionIds: manualPicked.map((q) => q.id),
        autoFilter: {
          examId: filterExamId,
          subject: filterSubject,
          topic: filterTopic,
          difficulty: filterDifficulty,
          count: autoCount,
        },
      };

      const res = await fetch('/api/admin/mocks/builder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.test) {
        setErrorMsg(data?.error || 'Could not publish mock test.');
        return;
      }
      setPublishedResult(data);
    } finally {
      setPublishing(false);
    }
  }

  function copyPublicUrl() {
    if (!publishedResult?.testUrl) return;
    const full = `${window.location.origin}${publishedResult.testUrl}`;
    navigator.clipboard?.writeText(full).catch(() => {});
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 2000);
  }

  if (publishedResult) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="mt-4 text-2xl font-extrabold text-[#0E1324]">
          Mock Test Published Live!
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          <strong>{publishedResult.test.title}</strong> is live with{' '}
          <strong>{publishedResult.questionCount}</strong> shared bank
          question(s).
        </p>

        <div className="mx-auto mt-6 flex max-w-lg items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs">
          <span className="truncate font-mono font-bold text-[#0E1324]">
            {publishedResult.testUrl}
          </span>
          <button
            type="button"
            onClick={copyPublicUrl}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#FF6B00] px-3 py-1.5 font-bold text-white"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>{copiedUrl ? 'Copied!' : 'Copy Test URL'}</span>
          </button>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={publishedResult.testUrl}
            className="rounded-xl bg-[#0E1324] px-5 py-2.5 text-xs font-bold text-white"
          >
            Open Live CBT Room
          </Link>
          <button
            type="button"
            onClick={() => {
              setPublishedResult(null);
              setTitle('');
              setManualPicked([]);
              setStep(1);
            }}
            className="rounded-xl border border-[#E2E8F0] bg-white px-5 py-2.5 text-xs font-bold text-[#0E1324]"
          >
            Build Another Mock
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#0E1324]">
            <Sparkles className="h-6 w-6 text-[#FF6B00]" />
            <span>Smart Mock Test Builder Wizard</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Assemble new mock tests from shared multi-exam Question Bank records
            (#17) without duplicating questions.
          </p>
        </div>

        <Link
          href="/admin/mocks"
          className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
        >
          Manage Existing Mocks
        </Link>
      </div>

      {/* Wizard Step Indicator */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-2 sm:grid-cols-4">
        {[
          { num: 1, label: '1. Test Basics' },
          { num: 2, label: '2. Rules & Timing' },
          { num: 3, label: '3. Question Picker' },
          { num: 4, label: '4. Preview & Publish' },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num)}
            className={`rounded-xl px-3 py-2.5 text-xs font-extrabold transition ${
              step === s.num
                ? 'bg-[#FF6B00] text-white shadow-xs'
                : 'text-slate-600 hover:bg-[#F8FAFC] hover:text-[#0E1324]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* STEP 1: BASICS */}
      {step === 1 && (
        <div className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <h2 className="text-base font-extrabold text-[#0E1324]">
            Step 1: Basic Test Configuration
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AdminField label="Mock Test Title" required className="sm:col-span-2">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. SSC CGL Tier-1 Pattern Full Mock #4"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324]"
              />
            </AdminField>

            <AdminField label="Target Exam">
              <select
                value={examId}
                onChange={(e) => {
                  setExamId(e.target.value);
                  setFilterExamId(e.target.value || 'all');
                }}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324]"
              >
                <option value="">General / Multi-Exam</option>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </select>
            </AdminField>

            <AdminField label="Test Format">
              <select
                value={testType}
                onChange={(e) => setTestType(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324]"
              >
                <option value="full_mock">Full-Length Mock</option>
                <option value="sectional">Sectional Test</option>
                <option value="topic">Topic-Wise Test</option>
                <option value="daily_quiz">Daily Free Quiz</option>
                <option value="live">Live All-India Test</option>
              </select>
            </AdminField>

            <AdminField label="Subject Label (Optional)">
              <input
                type="text"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="e.g. Quantitative Aptitude"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324]"
              />
            </AdminField>

            <AdminField label="Topic Label (Optional)">
              <input
                type="text"
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                placeholder="e.g. Percentage"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324]"
              />
            </AdminField>

            <AdminField label="Duration">
              <div className="flex items-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                <input
                  type="number"
                  min={1}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-bold text-[#0E1324] focus:outline-none"
                />
                <span className="border-l border-[#E2E8F0] bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-600">
                  Min
                </span>
              </div>
            </AdminField>

            <AdminField label="Positive / Negative Marks">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.25"
                  value={posMarks}
                  onChange={(e) => setPosMarks(e.target.value)}
                  placeholder="+2"
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm font-bold text-[#0E1324]"
                />
                <input
                  type="number"
                  step="0.05"
                  value={negMarks}
                  onChange={(e) => setNegMarks(e.target.value)}
                  placeholder="-0.5"
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm font-bold text-[#0E1324]"
                />
              </div>
            </AdminField>

            <AdminField label="Expected Cutoff Marks">
              <input
                type="number"
                step="0.5"
                value={cutoffMarks}
                onChange={(e) => setCutoffMarks(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324]"
              />
            </AdminField>

            <AdminField label="Access Mode">
              <select
                value={isFree ? 'free' : batchId}
                onChange={(e) => {
                  if (e.target.value === 'free') {
                    setIsFree(true);
                    setBatchId('');
                  } else {
                    setIsFree(false);
                    setBatchId(e.target.value);
                  }
                }}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324]"
              >
                <option value="free">Free for All Students</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    Paid Batch: {b.title}
                  </option>
                ))}
              </select>
            </AdminField>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="rounded-xl bg-[#FF6B00] px-6 py-2.5 text-xs font-bold text-white"
            >
              Next: Rules &amp; Timing →
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: RULES */}
      {step === 2 && (
        <div className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <h2 className="text-base font-extrabold text-[#0E1324]">
            Step 2: Exam Hall Rules (#9)
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                key: 'timing',
                title: 'Sectional Timing Enabled',
                desc: 'Each subject section gets an individual countdown; auto-advances when time runs out.',
                checked: sectionalTiming,
                onChange: setSectionalTiming,
              },
              {
                key: 'locking',
                title: 'Sectional Locking Enabled',
                desc: 'Students cannot jump back or ahead across sections until moving to the next section.',
                checked: sectionalLocking,
                onChange: setSectionalLocking,
              },
              {
                key: 'shuffleQ',
                title: 'Shuffle Question Order',
                desc: 'Randomizes question ordering cleanly per test session.',
                checked: shuffleQuestions,
                onChange: setShuffleQuestions,
              },
              {
                key: 'shuffleO',
                title: 'Shuffle Option Ordering',
                desc: 'Randomizes option labels cleanly during attempts.',
                checked: shuffleOptions,
                onChange: setShuffleOptions,
              },
            ].map((rule) => (
              <label
                key={rule.key}
                className={`flex cursor-pointer items-start justify-between gap-3 rounded-2xl border p-4 ${
                  rule.checked
                    ? 'border-[#FF6B00] bg-[#FFF7ED]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <div>
                  <p className="text-sm font-bold text-[#0E1324]">
                    {rule.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">{rule.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={rule.checked}
                  onChange={(e) => rule.onChange(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#FF6B00]"
                />
              </label>
            ))}
          </div>

          {sectionalTiming && distinctPickedSections.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-extrabold uppercase text-[#0E1324]">
                Per-Section Minutes (Optional)
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {distinctPickedSections.map((sec) => (
                  <AdminField key={sec} label={sec}>
                    <input
                      type="number"
                      min={1}
                      value={sectionDurations[sec] || ''}
                      onChange={(e) =>
                        setSectionDurations((prev) => ({
                          ...prev,
                          [sec]: Number(e.target.value) || '',
                        }))
                      }
                      placeholder="Auto split"
                      className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-bold text-[#0E1324]"
                    />
                  </AdminField>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="rounded-xl border border-[#E2E8F0] px-5 py-2.5 text-xs font-bold text-[#0E1324]"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="rounded-xl bg-[#FF6B00] px-6 py-2.5 text-xs font-bold text-white"
            >
              Next: Pick Shared Questions →
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: QUESTION PICKER (#17 question_exam_map) */}
      {step === 3 && (
        <div className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0E1324]">
                <Layers className="h-4 w-4 text-[#FF6B00]" />
                <span>Step 3: Shared Question Picker (#17)</span>
              </h2>
              <p className="text-xs text-slate-500">
                Queries questions mapped via <code>question_exam_map</code>. Zero duplicate copies created!
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
              <button
                type="button"
                onClick={() => setPickMode('auto')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${
                  pickMode === 'auto'
                    ? 'bg-[#0E1324] text-white'
                    : 'text-slate-600'
                }`}
              >
                Auto-Pick by Filter
              </button>
              <button
                type="button"
                onClick={() => setPickMode('manual')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${
                  pickMode === 'manual'
                    ? 'bg-[#0E1324] text-white'
                    : 'text-slate-600'
                }`}
              >
                Manual Pick ({manualPicked.length})
              </button>
            </div>
          </div>

          {/* Pool Filter Row */}
          <div className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-2 lg:grid-cols-5">
            <select
              value={filterExamId}
              onChange={(e) => setFilterExamId(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0E1324]"
            >
              <option value="all">All Mapped Exams</option>
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>

            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0E1324]"
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={filterTopic}
              onChange={(e) => setFilterTopic(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0E1324]"
            >
              <option value="all">All Topics</option>
              {topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={filterDifficulty}
              onChange={(e) => setFilterDifficulty(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0E1324]"
            >
              <option value="all">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="moderate">Moderate</option>
              <option value="hard">Hard</option>
            </select>

            <div className="flex items-center justify-center rounded-xl border border-orange-200 bg-[#FFF7ED] px-3 py-2 text-xs font-extrabold text-[#FF6B00]">
              {loadingPool ? 'Counting...' : `${availableCount} Available`}
            </div>
          </div>

          {pickMode === 'auto' ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
              <AdminField
                label="Questions to Auto-Pick"
                helper={`Randomly samples up to your target count from the ${availableCount} matching shared questions.`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {[10, 25, 50, 100].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAutoCount(c)}
                      className={`rounded-xl border px-4 py-2 text-xs font-bold ${
                        autoCount === c
                          ? 'border-[#FF6B00] bg-[#FFF7ED] text-[#FF6B00]'
                          : 'border-[#E2E8F0] bg-white text-[#0E1324]'
                      }`}
                    >
                      {c} Qs
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={autoCount}
                    onChange={(e) => setAutoCount(Number(e.target.value) || 1)}
                    className="w-24 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-bold text-[#0E1324]"
                  />
                </div>
              </AdminField>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search bank questions to manually pick..."
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs text-[#0E1324]"
                />
              </div>

              <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-[#E2E8F0]">
                {poolQuestions.map((q) => {
                  const picked = manualPickedIds.has(q.id);
                  return (
                    <div
                      key={q.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs hover:bg-[#F8FAFC]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-[#0E1324]">
                          {q.question_en}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {q.section_name}
                          {q.chapter_name ? ` • ${q.chapter_name}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleManualQuestion(q)}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 font-bold ${
                          picked
                            ? 'bg-emerald-600 text-white'
                            : 'border border-[#E2E8F0] bg-white text-[#0E1324] hover:border-[#FF6B00]'
                        }`}
                      >
                        {picked ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Added
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" /> Pick
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {manualPicked.length > 0 && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                  <p className="text-xs font-extrabold text-emerald-800">
                    Picked Questions ({manualPicked.length})
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {manualPicked.map((q, i) => (
                      <span
                        key={q.id}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0E1324] shadow-xs"
                      >
                        <span>
                          #{i + 1} {q.section_name}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleManualQuestion(q)}
                          className="text-rose-500 hover:text-rose-700"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="rounded-xl border border-[#E2E8F0] px-5 py-2.5 text-xs font-bold text-[#0E1324]"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="rounded-xl bg-[#FF6B00] px-6 py-2.5 text-xs font-bold text-white"
            >
              Next: Preview &amp; Publish →
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: CBT PREVIEW & PUBLISH */}
      {step === 4 && (
        <div className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-[#0E1324]">
              Step 4: Validation, Student CBT Preview &amp; Publish
            </h2>
            <button
              type="button"
              disabled={previewQuestions.length === 0}
              onClick={() => setShowCbtPreview((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00] disabled:opacity-40"
            >
              <Eye className="h-4 w-4 text-[#FF6B00]" />
              <span>
                {showCbtPreview ? 'Hide CBT Preview' : 'Open Student CBT Preview'}
              </span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs text-slate-500">Title</p>
              <p className="mt-1 truncate text-sm font-extrabold text-[#0E1324]">
                {title || 'Untitled Mock'}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs text-slate-500">Shared Questions</p>
              <p className="mt-1 text-sm font-extrabold text-[#FF6B00]">
                {effectiveCount} Qs
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs text-slate-500">Duration &amp; Marking</p>
              <p className="mt-1 text-sm font-extrabold text-[#0E1324]">
                {durationMinutes} Min (+{posMarks} / -{negMarks})
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs text-slate-500">CBT Security Rules</p>
              <p className="mt-1 text-xs font-bold text-[#0E1324]">
                {sectionalTiming ? 'Sectional Timer • ' : ''}
                {sectionalLocking ? 'Locked Sections • ' : ''}
                {shuffleQuestions ? 'Shuffled Qs' : 'Ordered'}
              </p>
            </div>
          </div>

          {validationErrors.length > 0 ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
              {validationErrors.join(' ')}
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
              Validation Passed: Test metadata, marking rules, and{' '}
              {effectiveCount} question(s) are ready to go live.
            </div>
          )}

          {showCbtPreview && previewQuestions[0] && (
            <div className="rounded-2xl border-2 border-slate-200 bg-[#F8FAFC] p-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 text-xs">
                <span className="font-extrabold text-[#0E1324]">
                  CBT Preview — {title || 'Mock Test'}
                </span>
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-mono font-bold text-emerald-700">
                  {durationMinutes}:00
                </span>
              </div>
              <p className="mt-4 text-sm font-semibold text-[#0E1324]">
                Q1. {previewQuestions[0].question_en}
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {(previewQuestions[0].options_en ?? []).map((opt, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#0E1324]"
                  >
                    <strong>{String.fromCharCode(65 + idx)}.</strong> {opt}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="rounded-xl border border-[#E2E8F0] px-5 py-2.5 text-xs font-bold text-[#0E1324]"
            >
              ← Back
            </button>
            <button
              type="button"
              disabled={publishing || validationErrors.length > 0}
              onClick={handlePublishMock}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#EA580C] disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {publishing
                  ? 'Publishing Mock...'
                  : 'Publish & Copy Public Test URL'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
