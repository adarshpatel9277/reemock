'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Briefcase,
  ChevronDown,
  ChevronRight,
  FileText,
  FlaskConical,
  GraduationCap,
  Landmark,
  Laptop,
  Sparkles,
} from 'lucide-react';
import {
  EmptySlotPromptModal,
  ExplorerBreadcrumb,
  MockSlotList,
  useExplorerTransition,
} from '@/components/ExplorerShared';

function getCourseIcon(slug) {
  const s = String(slug || '').toLowerCase();
  if (s === 'ba') return BookOpen;
  if (s === 'bsc') return FlaskConical;
  if (s === 'bca') return Laptop;
  if (s === 'bcom') return Landmark;
  if (s === 'bba') return Briefcase;
  return GraduationCap;
}

export default function UniversityExplorerClient({
  courses = [],
  slotsIndex = {},
  theoryBySubjectId = {},
  initialCourseSlug = '',
  initialSemesterNumber = '',
  initialSubjectSlug = '',
}) {
  const initialCourse = useMemo(
    () => courses.find((c) => c.slug === initialCourseSlug) || null,
    [courses, initialCourseSlug]
  );

  const initialSem = useMemo(() => {
    if (!initialCourse || !initialSemesterNumber) return null;
    return (
      (initialCourse.semesters || []).find(
        (s) => String(s.semester_number) === String(initialSemesterNumber)
      ) || null
    );
  }, [initialCourse, initialSemesterNumber]);

  const initialSubj = useMemo(() => {
    if (!initialSem || !initialSubjectSlug) return null;
    return (
      (initialSem.subjects || []).find((s) => s.slug === initialSubjectSlug) ||
      null
    );
  }, [initialSem, initialSubjectSlug]);

  const [selectedCourseId, setSelectedCourseId] = useState(
    initialCourse?.id || null
  );
  const [selectedSemId, setSelectedSemId] = useState(initialSem?.id || null);
  const [selectedSubjId, setSelectedSubjId] = useState(initialSubj?.id || null);
  const [expandedTheoryIds, setExpandedTheoryIds] = useState({});
  const [emptyModalSlot, setEmptyModalSlot] = useState(null);

  const { leavingKey, exitingPanel, animSeq, transitionTo } =
    useExplorerTransition();

  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || null,
    [courses, selectedCourseId]
  );

  const selectedSemester = useMemo(
    () =>
      selectedCourse?.semesters?.find((s) => s.id === selectedSemId) || null,
    [selectedCourse, selectedSemId]
  );

  const selectedSubject = useMemo(
    () =>
      selectedSemester?.subjects?.find((s) => s.id === selectedSubjId) || null,
    [selectedSemester, selectedSubjId]
  );

  const level = !selectedCourse
    ? 1
    : !selectedSemester
      ? 2
      : !selectedSubject
        ? 3
        : 4;

  function syncUrl(courseSlug, semNum, subjSlug) {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (courseSlug) params.set('course', courseSlug);
    if (semNum) params.set('sem', String(semNum));
    if (subjSlug) params.set('subject', subjSlug);
    const qs = params.toString();
    window.history.replaceState(
      null,
      '',
      qs ? `/university?${qs}` : '/university'
    );
  }

  function goLevel1() {
    transitionTo(null, () => {
      setSelectedCourseId(null);
      setSelectedSemId(null);
      setSelectedSubjId(null);
      syncUrl('', '', '');
    });
  }

  function goLevel2(course) {
    transitionTo(`course-${course.id}`, () => {
      setSelectedCourseId(course.id);
      setSelectedSemId(null);
      setSelectedSubjId(null);
      syncUrl(course.slug, '', '');
    });
  }

  function goLevel3(sem) {
    transitionTo(`sem-${sem.id}`, () => {
      setSelectedSemId(sem.id);
      setSelectedSubjId(null);
      syncUrl(selectedCourse?.slug || '', sem.semester_number, '');
    });
  }

  function goLevel4(subj) {
    transitionTo(`subj-${subj.id}`, () => {
      setSelectedSubjId(subj.id);
      syncUrl(
        selectedCourse?.slug || '',
        selectedSemester?.semester_number || '',
        subj.slug
      );
    });
  }

  function handleBack() {
    if (level === 4) {
      transitionTo(null, () => {
        setSelectedSubjId(null);
        syncUrl(
          selectedCourse?.slug || '',
          selectedSemester?.semester_number || '',
          ''
        );
      });
    } else if (level === 3) {
      transitionTo(null, () => {
        setSelectedSemId(null);
        setSelectedSubjId(null);
        syncUrl(selectedCourse?.slug || '', '', '');
      });
    } else if (level === 2) {
      goLevel1();
    }
  }

  const breadcrumbs = [
    {
      key: 'root',
      label: 'All Courses',
      onClick: level > 1 ? goLevel1 : null,
    },
  ];
  if (selectedCourse) {
    breadcrumbs.push({
      key: `course-${selectedCourse.id}`,
      label: selectedCourse.name,
      onClick:
        level > 2
          ? () =>
              transitionTo(null, () => {
                setSelectedSemId(null);
                setSelectedSubjId(null);
                syncUrl(selectedCourse.slug, '', '');
              })
          : null,
    });
  }
  if (selectedSemester) {
    breadcrumbs.push({
      key: `sem-${selectedSemester.id}`,
      label: selectedSemester.title,
      onClick:
        level > 3
          ? () =>
              transitionTo(null, () => {
                setSelectedSubjId(null);
                syncUrl(
                  selectedCourse?.slug || '',
                  selectedSemester.semester_number,
                  ''
                );
              })
          : null,
    });
  }
  if (selectedSubject) {
    breadcrumbs.push({
      key: `subj-${selectedSubject.id}`,
      label: selectedSubject.name,
      onClick: null,
    });
  }

  const evenSemesters = useMemo(
    () =>
      (selectedCourse?.semesters || []).filter((s) => s.exam_mode === 'mcq'),
    [selectedCourse]
  );
  const oddSemesters = useMemo(
    () =>
      (selectedCourse?.semesters || []).filter((s) => s.exam_mode === 'theory'),
    [selectedCourse]
  );

  const activeSlotsMap = selectedSubject
    ? slotsIndex?.[selectedSubject.id] || {}
    : {};
  const mockOneId =
    activeSlotsMap?.[1]?.id && Number(activeSlotsMap[1]?.questionCount || 0) > 0
      ? activeSlotsMap[1].id
      : null;

  const theoryQuestions = useMemo(() => {
    if (!selectedSubject) return [];
    return theoryBySubjectId[selectedSubject.id] || [];
  }, [selectedSubject, theoryBySubjectId]);

  const theoryByUnit = useMemo(() => {
    const map = new Map();
    theoryQuestions.forEach((q) => {
      const unit = q.unit_name || 'Unit 1';
      if (!map.has(unit)) map.set(unit, []);
      map.get(unit).push(q);
    });
    return Array.from(map.entries());
  }, [theoryQuestions]);

  function toggleTheoryAnswer(id) {
    setExpandedTheoryIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
              <GraduationCap className="h-3.5 w-3.5" />
              NEP-2020 3-Year University Semester Explorer
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
              {selectedSubject
                ? `${selectedCourse.name} · ${selectedSubject.name}`
                : selectedSemester
                  ? `${selectedCourse.name} — ${selectedSemester.title}`
                  : selectedCourse
                    ? `${selectedCourse.name} Semesters (Odd Theory / Even MCQ)`
                    : 'Choose Your University Course'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {selectedSubject
                ? selectedSemester?.exam_mode === 'mcq'
                  ? '50 numbered university MCQ mock tests with 0 negative marking.'
                  : 'Unit-wise most expected Short & Long Theory questions with model answers and model paper slots.'
                : 'Even Semesters follow MCQ Pattern (75–100 Qs, 0 Negative). Odd Semesters follow Theory Pattern.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-xl border border-[#E2E8F0] bg-[#F3F8FF] px-3 py-1.5 text-xs font-bold text-[#0E1324]">
              Even Sem: MCQ · 0 Negative
            </span>
            <span className="rounded-xl border border-[#E2E8F0] bg-[#FFF7ED] px-3 py-1.5 text-xs font-bold text-[#FF6B00]">
              Odd Sem: Theory Q&amp;A
            </span>
          </div>
        </div>
      </div>

      {/* Breadcrumb */}
      <ExplorerBreadcrumb
        items={breadcrumbs}
        onBack={level > 1 ? handleBack : null}
      />

      {/* LEVEL 1: COURSES */}
      {level === 1 && (
        <div
          key={`u1-${animSeq}`}
          className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-5 ${
            exitingPanel ? 'animate-explorer-out' : ''
          }`}
        >
          {courses.map((course, idx) => {
            const Icon = getCourseIcon(course.slug);
            const cardKey = `course-${course.id}`;
            const isPicked = leavingKey === cardKey;
            const isDimmed = Boolean(leavingKey && !isPicked);

            return (
              <button
                key={course.id}
                type="button"
                onClick={() => goLevel2(course)}
                style={{ animationDelay: `${Math.min(idx * 25, 200)}ms` }}
                className={`animate-explorer-in group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-150 ${
                  isPicked
                    ? 'scale-[1.02] border-[#FF6B00] bg-[#FFF7ED] shadow-md'
                    : isDimmed
                      ? 'scale-95 border-[#E2E8F0] bg-white opacity-0'
                      : 'border-[#E2E8F0] bg-white shadow-xs hover:border-[#FF6B00]/70 hover:shadow-md'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324] transition-colors group-hover:border-[#FF6B00]/40 group-hover:bg-[#FFF7ED] group-hover:text-[#FF6B00]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-[#F3F8FF] px-2.5 py-0.5 text-[11px] font-bold text-[#0E1324]">
                      {course.total_semesters || 6} Sem
                    </span>
                  </div>

                  <h2 className="mt-4 text-xl font-extrabold text-[#0E1324]">
                    {course.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {course.duration_years || 3}-Year NEP-2020 Degree
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#FF6B00]">
                  <span>Select Semester</span>
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* LEVEL 2: SEMESTERS (EVEN MCQ / ODD THEORY) */}
      {level === 2 && selectedCourse && (
        <div
          key={`u2-${selectedCourse.id}-${animSeq}`}
          className={`space-y-6 ${exitingPanel ? 'animate-explorer-out' : ''}`}
        >
          {/* Even Semesters (MCQ Pattern) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#0E1324]">
                Even Semesters (MCQ Pattern): 2nd Sem, 4th Sem, 6th Sem
              </h2>
              <span className="rounded-full bg-[#F3F8FF] px-3 py-1 text-xs font-bold text-[#0E1324]">
                75–100 MCQs · 0 Negative Marking
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {evenSemesters.map((sem, idx) => {
                const cardKey = `sem-${sem.id}`;
                const isPicked = leavingKey === cardKey;
                const isDimmed = Boolean(leavingKey && !isPicked);
                return (
                  <button
                    key={sem.id}
                    type="button"
                    onClick={() => goLevel3(sem)}
                    style={{ animationDelay: `${idx * 25}ms` }}
                    className={`animate-explorer-in group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-150 ${
                      isPicked
                        ? 'scale-[1.02] border-[#FF6B00] bg-[#FFF7ED] shadow-md'
                        : isDimmed
                          ? 'scale-95 border-[#E2E8F0] bg-white opacity-0'
                          : 'border-[#E2E8F0] bg-white shadow-xs hover:border-[#FF6B00]/70 hover:shadow-md'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          MCQ
                        </span>
                        <span className="text-xs font-semibold text-slate-500">
                          {(sem.subjects || []).length} Subjects
                        </span>
                      </div>
                      <h3 className="mt-3 text-lg font-extrabold text-[#0E1324]">
                        {sem.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        50 Objective Mock Slots per subject · 0 Negative
                      </p>
                    </div>
                    <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#FF6B00]">
                      <span>View Subjects</span>
                      <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Odd Semesters (Theory Pattern) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#0E1324]">
                Odd Semesters (Theory Pattern): 1st Sem, 3rd Sem, 5th Sem
              </h2>
              <span className="rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
                Expected Short &amp; Long Q&amp;A + Model Papers
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {oddSemesters.map((sem, idx) => {
                const cardKey = `sem-${sem.id}`;
                const isPicked = leavingKey === cardKey;
                const isDimmed = Boolean(leavingKey && !isPicked);
                return (
                  <button
                    key={sem.id}
                    type="button"
                    onClick={() => goLevel3(sem)}
                    style={{ animationDelay: `${(idx + 3) * 25}ms` }}
                    className={`animate-explorer-in group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-150 ${
                      isPicked
                        ? 'scale-[1.02] border-[#FF6B00] bg-[#FFF7ED] shadow-md'
                        : isDimmed
                          ? 'scale-95 border-[#E2E8F0] bg-white opacity-0'
                          : 'border-[#E2E8F0] bg-white shadow-xs hover:border-[#FF6B00]/70 hover:shadow-md'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#FFF7ED] px-2.5 py-0.5 text-[11px] font-bold text-[#FF6B00]">
                          Theory
                        </span>
                        <span className="text-xs font-semibold text-slate-500">
                          {(sem.subjects || []).length} Subjects
                        </span>
                      </div>
                      <h3 className="mt-3 text-lg font-extrabold text-[#0E1324]">
                        {sem.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Unit-wise Expected Theory Q&amp;A + Model Papers
                      </p>
                    </div>
                    <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#FF6B00]">
                      <span>View Subjects</span>
                      <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* LEVEL 3: SUBJECTS INSIDE SELECTED SEMESTER */}
      {level === 3 && selectedSemester && (
        <div
          key={`u3-${selectedSemester.id}-${animSeq}`}
          className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${
            exitingPanel ? 'animate-explorer-out' : ''
          }`}
        >
          {(selectedSemester.subjects || []).map((subj, idx) => {
            const cardKey = `subj-${subj.id}`;
            const isPicked = leavingKey === cardKey;
            const isDimmed = Boolean(leavingKey && !isPicked);
            const isMcq = selectedSemester.exam_mode === 'mcq';
            const subjSlots = slotsIndex?.[subj.id] || {};
            const readyMocks = Object.values(subjSlots).filter(
              (m) => Number(m?.questionCount || 0) > 0
            ).length;
            const theoryCount = (theoryBySubjectId[subj.id] || []).length;

            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => goLevel4(subj)}
                style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
                className={`animate-explorer-in group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-150 ${
                  isPicked
                    ? 'scale-[1.02] border-[#FF6B00] bg-[#FFF7ED] shadow-md'
                    : isDimmed
                      ? 'scale-95 border-[#E2E8F0] bg-white opacity-0'
                      : 'border-[#E2E8F0] bg-white shadow-xs hover:border-[#FF6B00]/70 hover:shadow-md'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        isMcq
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-[#FFF7ED] text-[#FF6B00]'
                      }`}
                    >
                      {isMcq ? 'MCQ Pattern' : 'Theory Pattern'}
                    </span>
                    <span className="text-[11px] font-bold text-slate-500">
                      {isMcq
                        ? readyMocks > 0
                          ? `${readyMocks} / 50 Ready`
                          : '50 Mock Slots'
                        : `${theoryCount} Expected Qs`}
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-extrabold text-[#0E1324]">
                    {subj.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {isMcq
                      ? '50 Numbered MCQ Mocks (#001 – #050) · 0 Negative'
                      : 'Unit-wise Expected Short & Long Q&A + Model Papers'}
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#FF6B00]">
                  <span>{isMcq ? 'Open 50 MCQ Mocks' : 'Open Theory Q&A'}</span>
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* LEVEL 4: EVEN (50 MCQ SLOTS) OR ODD (THEORY Q&A + MODEL PAPERS) */}
      {level === 4 && selectedSemester && selectedSubject && (
        <div
          key={`u4-${selectedSubject.id}-${animSeq}`}
          className={`space-y-6 ${exitingPanel ? 'animate-explorer-out' : ''}`}
        >
          {selectedSemester.exam_mode === 'mcq' ? (
            <MockSlotList
              titlePrefix={`${selectedCourse.name} ${selectedSubject.name}`}
              defaultMetaText="75–100 MCQs · 90 Min · +1 / 0 Negative Marking"
              slotsByNumber={activeSlotsMap}
              onOpenEmptySlot={(slotNum) => setEmptyModalSlot(slotNum)}
            />
          ) : (
            <>
              {/* Odd Theory: Unit-wise Most Expected Theory Q&A Accordion */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
                      <Sparkles className="h-3.5 w-3.5" />
                      Unit-Wise Most Expected Theory Questions
                    </span>
                    <h2 className="mt-2 text-lg font-extrabold text-[#0E1324]">
                      {selectedSubject.name} — Short &amp; Long Answer Bank
                    </h2>
                  </div>
                  <span className="rounded-full bg-[#F3F8FF] px-3 py-1 text-xs font-bold text-[#0E1324]">
                    {theoryQuestions.length} Questions
                  </span>
                </div>

                {theoryByUnit.length > 0 ? (
                  <div className="mt-5 space-y-5">
                    {theoryByUnit.map(([unitName, qList]) => (
                      <div key={unitName} className="space-y-2.5">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                          {unitName}
                        </h3>
                        <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#E2E8F0]">
                          {qList.map((tq, idx) => {
                            const isOpen = Boolean(expandedTheoryIds[tq.id]);
                            return (
                              <div key={tq.id} className="bg-white">
                                <button
                                  type="button"
                                  onClick={() => toggleTheoryAnswer(tq.id)}
                                  className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-[#F8FAFC]"
                                >
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="rounded bg-[#0E1324] px-2 py-0.5 text-[10px] font-bold text-white">
                                        Q{idx + 1}
                                      </span>
                                      <span
                                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                          tq.question_type === 'short'
                                            ? 'bg-[#F3F8FF] text-[#0E1324]'
                                            : 'bg-[#FFF7ED] text-[#FF6B00]'
                                        }`}
                                      >
                                        {tq.question_type === 'short'
                                          ? 'Short Answer'
                                          : 'Long Answer'}
                                      </span>
                                      {tq.is_expected && (
                                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                          Most Expected
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-sm font-bold text-[#0E1324]">
                                      {tq.question_en}
                                    </p>
                                  </div>
                                  <ChevronDown
                                    className={`mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                                      isOpen ? 'rotate-180 text-[#FF6B00]' : ''
                                    }`}
                                  />
                                </button>

                                {isOpen && (
                                  <div className="animate-explorer-in border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-4">
                                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF6B00]">
                                      Model Answer
                                    </p>
                                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#0E1324]">
                                      {tq.model_answer_en ||
                                        'Model answer outline is being updated by faculty.'}
                                    </p>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center">
                    <FileText className="mx-auto h-7 w-7 text-[#FF6B00]" />
                    <p className="mt-2 text-sm font-bold text-[#0E1324]">
                      Expected theory questions for {selectedSubject.name} are
                      managed in Admin Studio.
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Unit-wise Short &amp; Long answer model papers will appear
                      here automatically once added.
                    </p>
                  </div>
                )}
              </div>

              {/* Model Paper Slots for Odd Theory Subject */}
              <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
                <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5">
                  <h2 className="text-sm font-extrabold text-[#0E1324]">
                    University Model Paper Slots (#001 – #005)
                  </h2>
                  <p className="text-xs text-slate-500">
                    NEP-2020 3-Hour Subjective Model Papers (Section A Short ·
                    Section B/C Long).
                  </p>
                </div>
                <div className="divide-y divide-[#E2E8F0]">
                  {[1, 2, 3, 4, 5].map((num) => {
                    const mock = activeSlotsMap[num] || null;
                    const qCount = Number(mock?.questionCount || 0);
                    const isPopulated = Boolean(mock?.id && qCount > 0);
                    const code = `#${String(num).padStart(3, '0')}`;
                    return (
                      <div
                        key={num}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                      >
                        <div className="flex items-center gap-3">
                          <span className="inline-flex w-14 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1.5 font-mono text-xs font-extrabold text-[#0E1324]">
                            {code}
                          </span>
                          <div>
                            <p className="text-sm font-bold text-[#0E1324]">
                              {mock?.title ||
                                `${selectedCourse.name} ${selectedSubject.name} Model Paper ${code}`}
                            </p>
                            <p className="text-xs text-slate-500">
                              NEP-2020 Theory Model Paper · 75 Marks · 180 Min
                            </p>
                          </div>
                        </div>
                        {isPopulated ? (
                          <Link
                            href={`/test/${mock.id}`}
                            className="rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
                          >
                            Open Paper →
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setEmptyModalSlot(num)}
                            className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
                          >
                            Open Paper →
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      <EmptySlotPromptModal
        slotNumber={emptyModalSlot}
        slotLabel={
          selectedCourse && selectedSubject
            ? `${selectedCourse.name} — ${selectedSubject.name}`
            : ''
        }
        mockOneId={mockOneId}
        practiceHref="/practice"
        onClose={() => setEmptyModalSlot(null)}
      />
    </div>
  );
}
