'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Filter,
  Languages,
  Layers,
  Lock,
  Play,
  ShieldCheck,
  StickyNote,
  XCircle,
} from 'lucide-react';
import VideoSolutionToggle from '@/components/VideoSolutionToggle';

export default function PyqLibraryClient({
  exams,
  materials,
  pyqMocks,
  practiceQuestions = [],
}) {
  const [activeTab, setActiveTab] = useState('pyq');
  const [examFilter, setExamFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [shiftFilter, setShiftFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [chapterFilter, setChapterFilter] = useState('all');

  // Chapter-Wise Practice state
  const [practiceExam, setPracticeExam] = useState('all');
  const [practiceSection, setPracticeSection] = useState('all');
  const [practiceChapter, setPracticeChapter] = useState('all');
  const [practiceLang, setPracticeLang] = useState('en');
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});

  const filterOptions = useMemo(() => {
    const years = new Set();
    const shifts = new Set();
    const subjects = new Set();
    const chapters = new Set();

    materials.forEach((m) => {
      if (m.year) years.add(String(m.year));
      if (m.shift) shifts.add(m.shift);
      if (m.subject) subjects.add(m.subject);
      if (m.chapter_name) chapters.add(m.chapter_name);
    });
    pyqMocks.forEach((t) => {
      if (t.year) years.add(String(t.year));
      if (t.shift) shifts.add(t.shift);
    });

    return {
      years: Array.from(years).sort((a, b) => Number(b) - Number(a)),
      shifts: Array.from(shifts).sort(),
      subjects: Array.from(subjects).sort(),
      chapters: Array.from(chapters).sort(),
    };
  }, [materials, pyqMocks]);

  const materialCounts = useMemo(() => {
    const counts = { pyq: 0, formula_sheet: 0, revision_note: 0 };
    materials.forEach((m) => {
      const t = m.material_type || 'pyq';
      if (counts[t] !== undefined) counts[t] += 1;
      else counts.pyq += 1;
    });
    return counts;
  }, [materials]);

  const filteredMaterials = useMemo(() => {
    if (!['pyq', 'formula_sheet', 'revision_note'].includes(activeTab)) {
      return [];
    }
    return materials.filter((item) => {
      const mType = item.material_type || 'pyq';
      if (mType !== activeTab) return false;
      if (examFilter !== 'all' && item.exam_id !== examFilter) return false;
      if (yearFilter !== 'all' && String(item.year) !== yearFilter) return false;
      if (shiftFilter !== 'all' && item.shift !== shiftFilter) return false;
      if (subjectFilter !== 'all' && item.subject !== subjectFilter)
        return false;
      if (chapterFilter !== 'all' && item.chapter_name !== chapterFilter)
        return false;
      return true;
    });
  }, [
    materials,
    activeTab,
    examFilter,
    yearFilter,
    shiftFilter,
    subjectFilter,
    chapterFilter,
  ]);

  const filteredMocks = useMemo(() => {
    return pyqMocks.filter((item) => {
      if (examFilter !== 'all' && item.exam_id !== examFilter) return false;
      if (yearFilter !== 'all' && String(item.year) !== yearFilter) return false;
      if (shiftFilter !== 'all' && item.shift !== shiftFilter) return false;
      return true;
    });
  }, [pyqMocks, examFilter, yearFilter, shiftFilter]);

  // Cascading Chapter-Wise Practice options: Exam -> Section -> Chapter
  const practiceSections = useMemo(() => {
    const secs = new Set();
    practiceQuestions.forEach((q) => {
      if (practiceExam !== 'all' && q.exam_id !== practiceExam) return;
      secs.add(q.section_name || 'General');
    });
    return Array.from(secs).sort();
  }, [practiceQuestions, practiceExam]);

  const practiceChapters = useMemo(() => {
    const chaps = new Set();
    practiceQuestions.forEach((q) => {
      if (practiceExam !== 'all' && q.exam_id !== practiceExam) return;
      const sec = q.section_name || 'General';
      if (practiceSection !== 'all' && sec !== practiceSection) return;
      chaps.add(q.chapter_name || sec);
    });
    return Array.from(chaps).sort();
  }, [practiceQuestions, practiceExam, practiceSection]);

  const filteredPracticeQuestions = useMemo(() => {
    return practiceQuestions.filter((q) => {
      if (practiceExam !== 'all' && q.exam_id !== practiceExam) return false;
      const sec = q.section_name || 'General';
      if (practiceSection !== 'all' && sec !== practiceSection) return false;
      const chap = q.chapter_name || sec;
      if (practiceChapter !== 'all' && chap !== practiceChapter) return false;
      return true;
    });
  }, [practiceQuestions, practiceExam, practiceSection, practiceChapter]);

  const safePracticeIdx = Math.min(
    practiceIdx,
    Math.max(0, filteredPracticeQuestions.length - 1)
  );
  const activeQuestion = filteredPracticeQuestions[safePracticeIdx] ?? null;

  const isPdfTab = ['pyq', 'formula_sheet', 'revision_note'].includes(
    activeTab
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          PYQ, Notes &amp; Chapter Practice Hub
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Access watermarked PYQ PDFs, formula sheets, revision notes, timed
          PYQ mocks, and interactive chapter-wise practice.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        {[
          {
            key: 'pyq',
            label: `PYQ PDFs (${materialCounts.pyq})`,
            icon: FileText,
          },
          {
            key: 'formula_sheet',
            label: `Formula Sheets (${materialCounts.formula_sheet})`,
            icon: Calculator,
          },
          {
            key: 'revision_note',
            label: `Revision Notes (${materialCounts.revision_note})`,
            icon: StickyNote,
          },
          {
            key: 'mocks',
            label: `Attempt PYQ as Mock (${pyqMocks.length})`,
            icon: Play,
          },
          {
            key: 'chapter_practice',
            label: `Chapter-Wise Practice (${practiceQuestions.length})`,
            icon: Layers,
          },
        ].map((tabItem) => {
          const Icon = tabItem.icon;
          const isCurrent = activeTab === tabItem.key;
          return (
            <button
              key={tabItem.key}
              type="button"
              onClick={() => setActiveTab(tabItem.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                isCurrent
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tabItem.label}</span>
            </button>
          );
        })}
      </div>

      {/* Chapter-Wise Practice Tab */}
      {activeTab === 'chapter_practice' ? (
        <div className="space-y-5">
          <div className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-400">
                <Filter className="h-3 w-3" /> Exam
              </label>
              <select
                value={practiceExam}
                onChange={(e) => {
                  setPracticeExam(e.target.value);
                  setPracticeSection('all');
                  setPracticeChapter('all');
                  setPracticeIdx(0);
                }}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">All Exams</option>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Section
              </label>
              <select
                value={practiceSection}
                onChange={(e) => {
                  setPracticeSection(e.target.value);
                  setPracticeChapter('all');
                  setPracticeIdx(0);
                }}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">All Sections</option>
                {practiceSections.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Chapter
              </label>
              <select
                value={practiceChapter}
                onChange={(e) => {
                  setPracticeChapter(e.target.value);
                  setPracticeIdx(0);
                }}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">All Chapters</option>
                {practiceChapters.map((chap) => (
                  <option key={chap} value={chap}>
                    {chap}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <div className="inline-flex w-full items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-950 p-1">
                <Languages className="ml-2 h-4 w-4 text-indigo-400" />
                <button
                  type="button"
                  onClick={() => setPracticeLang('en')}
                  className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    practiceLang === 'en'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setPracticeLang('hi')}
                  className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    practiceLang === 'hi'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  हिन्दी
                </button>
              </div>
            </div>
          </div>

          {activeQuestion ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-indigo-500/20 px-2.5 py-1 font-bold text-indigo-300">
                    Question {safePracticeIdx + 1} of{' '}
                    {filteredPracticeQuestions.length}
                  </span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                    {activeQuestion.section_name || 'General'}
                  </span>
                  {activeQuestion.chapter_name && (
                    <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-cyan-300">
                      {activeQuestion.chapter_name}
                    </span>
                  )}
                  {activeQuestion.topic_name && (
                    <span className="text-slate-400">
                      • {activeQuestion.topic_name}
                    </span>
                  )}
                </div>
                {activeQuestion.examName && (
                  <span className="font-medium text-indigo-300">
                    {activeQuestion.examName}
                  </span>
                )}
              </div>

              {(() => {
                const qText =
                  practiceLang === 'hi' && activeQuestion.question_hi
                    ? activeQuestion.question_hi
                    : activeQuestion.question_en;
                const opts =
                  practiceLang === 'hi' &&
                  Array.isArray(activeQuestion.options_hi) &&
                  activeQuestion.options_hi.some(Boolean)
                    ? activeQuestion.options_hi
                    : activeQuestion.options_en ?? [];
                const exp =
                  practiceLang === 'hi' && activeQuestion.explanation_hi
                    ? activeQuestion.explanation_hi
                    : activeQuestion.explanation_en;
                const chosen = selectedAnswers[activeQuestion.id];
                const hasChosen = chosen !== undefined;

                return (
                  <div className="mt-4 space-y-4">
                    <p className="whitespace-pre-wrap text-base font-medium leading-relaxed text-white">
                      {qText}
                    </p>

                    {activeQuestion.image_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={activeQuestion.image_url}
                        alt="Question diagram"
                        className="max-h-60 rounded-xl border border-slate-800 object-contain"
                      />
                    )}

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {opts.map((optText, optIdx) => {
                        const isRight = optIdx === activeQuestion.correct_option;
                        const isUser = optIdx === chosen;

                        let style =
                          'border-slate-800 bg-slate-950/70 text-slate-200 hover:border-indigo-500/50';
                        if (hasChosen) {
                          if (isRight) {
                            style =
                              'border-emerald-500/60 bg-emerald-500/15 text-emerald-200';
                          } else if (isUser && !isRight) {
                            style =
                              'border-rose-500/60 bg-rose-500/15 text-rose-200';
                          } else {
                            style =
                              'border-slate-800 bg-slate-950/50 text-slate-400';
                          }
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() =>
                              setSelectedAnswers((prev) => ({
                                ...prev,
                                [activeQuestion.id]: optIdx,
                              }))
                            }
                            className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${style}`}
                          >
                            <span className="flex items-start gap-2">
                              <span className="font-bold">
                                {String.fromCharCode(65 + optIdx)}.
                              </span>
                              <span>{optText}</span>
                            </span>
                            {hasChosen && isRight && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                            )}
                            {hasChosen && isUser && !isRight && (
                              <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {hasChosen && (
                      <div className="space-y-3 rounded-xl border border-indigo-500/25 bg-indigo-950/20 p-4 text-xs leading-relaxed text-slate-300">
                        <p>
                          <span className="font-semibold text-indigo-300">
                            Explanation:{' '}
                          </span>
                          {exp || 'No text explanation added yet.'}
                        </p>
                        <VideoSolutionToggle
                          url={activeQuestion.video_solution_url}
                        />
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
                <button
                  type="button"
                  disabled={safePracticeIdx === 0}
                  onClick={() =>
                    setPracticeIdx(Math.max(0, safePracticeIdx - 1))
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>

                <button
                  type="button"
                  disabled={
                    safePracticeIdx >= filteredPracticeQuestions.length - 1
                  }
                  onClick={() =>
                    setPracticeIdx(
                      Math.min(
                        filteredPracticeQuestions.length - 1,
                        safePracticeIdx + 1
                      )
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-40"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-800 p-10 text-center text-sm text-slate-400">
              <BookOpen className="mx-auto h-8 w-8 text-indigo-400" />
              <p className="mt-2">
                No accessible questions found for the selected Exam / Section /
                Chapter filters.
              </p>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Filters for PDF / Formula / Revision / PYQ Mock tabs */}
          <div className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-400">
                <Filter className="h-3 w-3" /> Exam
              </label>
              <select
                value={examFilter}
                onChange={(e) => setExamFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">All Exams</option>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Year
              </label>
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">All Years</option>
                {filterOptions.years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Shift
              </label>
              <select
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">All Shifts</option>
                {filterOptions.shifts.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Subject
              </label>
              <select
                value={subjectFilter}
                disabled={!isPdfTab}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none disabled:opacity-50"
              >
                <option value="all">All Subjects</option>
                {filterOptions.subjects.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Chapter Name
              </label>
              <select
                value={chapterFilter}
                disabled={!isPdfTab}
                onChange={(e) => setChapterFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none disabled:opacity-50"
              >
                <option value="all">All Chapters</option>
                {filterOptions.chapters.map((chap) => (
                  <option key={chap} value={chap}>
                    {chap}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Results */}
          {isPdfTab ? (
            filteredMaterials.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredMaterials.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-indigo-300">
                          {item.examName || 'Study Material'}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                            item.is_free
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : item.unlocked
                                ? 'bg-indigo-500/20 text-indigo-300'
                                : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {item.is_free
                            ? 'FREE'
                            : item.unlocked
                              ? 'UNLOCKED'
                              : 'PREMIUM'}
                        </span>
                      </div>
                      <h3 className="mt-2 font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        {[
                          item.year,
                          item.shift,
                          item.subject,
                          item.chapter_name,
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                    </div>

                    {item.unlocked ? (
                      <Link
                        href={`/pyq/view/${item.id}`}
                        className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>View Protected PDF</span>
                      </Link>
                    ) : (
                      <Link
                        href="/batches"
                        className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-500/20"
                      >
                        <Lock className="h-4 w-4" />
                        <span>Unlock via Batch</span>
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
                No materials found in this category matching the selected
                filters.
              </div>
            )
          ) : filteredMocks.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredMocks.map((test) => (
                <div
                  key={test.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-indigo-300">
                        {test.examName || 'PYQ Mock'}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                          test.is_free
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : test.unlocked
                              ? 'bg-indigo-500/20 text-indigo-300'
                              : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {test.is_free
                          ? 'FREE'
                          : test.unlocked
                            ? 'UNLOCKED'
                            : 'PREMIUM'}
                      </span>
                    </div>
                    <h3 className="mt-2 font-semibold text-white">
                      {test.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      {[test.year, test.shift].filter(Boolean).join(' • ')}
                    </p>
                    <div className="mt-3 flex items-center gap-4 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {test.duration_minutes} min
                      </span>
                      <span>
                        +{test.positive_marks} / -{test.negative_marks}
                      </span>
                    </div>
                  </div>

                  {test.unlocked ? (
                    <Link
                      href={`/test/${test.id}`}
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
                    >
                      <Play className="h-4 w-4" />
                      <span>Attempt PYQ Mock</span>
                    </Link>
                  ) : (
                    <Link
                      href="/batches"
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-500/20"
                    >
                      <Lock className="h-4 w-4" />
                      <span>Unlock via Batch</span>
                    </Link>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
              No PYQ mocks match the selected filters.
            </div>
          )}
        </>
      )}
    </div>
  );
}
