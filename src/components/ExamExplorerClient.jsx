'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BadgeCheck,
  BookOpen,
  Building2,
  ChevronRight,
  Cpu,
  GraduationCap,
  Landmark,
  Layers,
  Shield,
  TrainFront,
} from 'lucide-react';
import {
  EmptySlotPromptModal,
  ExplorerBreadcrumb,
  MockSlotList,
  useExplorerTransition,
} from '@/components/ExplorerShared';
import { getExamPatternPills } from '@/lib/catalogData';

function getCategoryIcon(slug) {
  const s = String(slug || '').toLowerCase();
  if (s.includes('ssc')) return Landmark;
  if (s.includes('police')) return BadgeCheck;
  if (s.includes('rail')) return TrainFront;
  if (s.includes('bank')) return Building2;
  if (s.includes('upsc')) return Shield;
  if (s.includes('teach')) return GraduationCap;
  if (s.includes('defen')) return Award;
  if (s.includes('engin') || s.includes('med')) return Cpu;
  return Layers;
}

export default function ExamExplorerClient({
  categories = [],
  slotsIndex = {},
  initialCategorySlug = '',
  initialExamSlug = '',
  initialSubjectSlug = '',
}) {
  const initialCat = useMemo(
    () =>
      categories.find((c) => c.slug === initialCategorySlug) ||
      (initialExamSlug
        ? categories.find((c) =>
            (c.exams || []).some((e) => e.slug === initialExamSlug)
          )
        : null) ||
      null,
    [categories, initialCategorySlug, initialExamSlug]
  );

  const initialExam = useMemo(
    () =>
      initialCat?.exams?.find((e) => e.slug === initialExamSlug) || null,
    [initialCat, initialExamSlug]
  );

  const initialSubjectKey = useMemo(() => {
    if (!initialExam || !initialSubjectSlug) return null;
    if (initialSubjectSlug === 'full') return 'full';
    const found = (initialExam.subjects || []).find(
      (s) => s.slug === initialSubjectSlug
    );
    return found ? found.id : null;
  }, [initialExam, initialSubjectSlug]);

  const [selectedCatId, setSelectedCatId] = useState(initialCat?.id || null);
  const [selectedExamId, setSelectedExamId] = useState(initialExam?.id || null);
  const [selectedSubjectKey, setSelectedSubjectKey] = useState(
    initialSubjectKey
  );
  const [emptyModalSlot, setEmptyModalSlot] = useState(null);

  const { leavingKey, exitingPanel, animSeq, transitionTo } =
    useExplorerTransition();

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === selectedCatId) || null,
    [categories, selectedCatId]
  );

  const selectedExam = useMemo(
    () =>
      selectedCategory?.exams?.find((e) => e.id === selectedExamId) || null,
    [selectedCategory, selectedExamId]
  );

  const selectedSubject = useMemo(() => {
    if (!selectedExam || !selectedSubjectKey) return null;
    if (selectedSubjectKey === 'full') {
      return {
        id: 'full',
        name: 'Full-Length Mocks',
        slug: 'full',
        question_count: selectedExam.pattern_json?.questions || 100,
        max_marks: selectedExam.pattern_json?.marks || 100,
      };
    }
    return (
      (selectedExam.subjects || []).find((s) => s.id === selectedSubjectKey) ||
      null
    );
  }, [selectedExam, selectedSubjectKey]);

  const level = !selectedCategory
    ? 1
    : !selectedExam
      ? 2
      : !selectedSubject
        ? 3
        : 4;

  function syncUrl(catSlug, examSlug, subjSlug) {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (catSlug) params.set('category', catSlug);
    if (examSlug) params.set('exam', examSlug);
    if (subjSlug) params.set('subject', subjSlug);
    const qs = params.toString();
    window.history.replaceState(null, '', qs ? `/exams?${qs}` : '/exams');
  }

  function goLevel1() {
    transitionTo(null, () => {
      setSelectedCatId(null);
      setSelectedExamId(null);
      setSelectedSubjectKey(null);
      syncUrl('', '', '');
    });
  }

  function goLevel2(cat) {
    transitionTo(`cat-${cat.id}`, () => {
      setSelectedCatId(cat.id);
      setSelectedExamId(null);
      setSelectedSubjectKey(null);
      syncUrl(cat.slug, '', '');
    });
  }

  function goLevel3(exam) {
    transitionTo(`exam-${exam.id}`, () => {
      setSelectedExamId(exam.id);
      setSelectedSubjectKey(null);
      syncUrl(selectedCategory?.slug || '', exam.slug, '');
    });
  }

  function goLevel4(subjectKey, subjectSlug) {
    transitionTo(`subj-${subjectKey}`, () => {
      setSelectedSubjectKey(subjectKey);
      syncUrl(selectedCategory?.slug || '', selectedExam?.slug || '', subjectSlug);
    });
  }

  function handleBack() {
    if (level === 4) {
      transitionTo(null, () => {
        setSelectedSubjectKey(null);
        syncUrl(selectedCategory?.slug || '', selectedExam?.slug || '', '');
      });
    } else if (level === 3) {
      transitionTo(null, () => {
        setSelectedExamId(null);
        setSelectedSubjectKey(null);
        syncUrl(selectedCategory?.slug || '', '', '');
      });
    } else if (level === 2) {
      goLevel1();
    }
  }

  const breadcrumbs = [
    {
      key: 'root',
      label: 'All Categories',
      onClick: level > 1 ? goLevel1 : null,
    },
  ];
  if (selectedCategory) {
    breadcrumbs.push({
      key: `cat-${selectedCategory.id}`,
      label: selectedCategory.name,
      onClick:
        level > 2
          ? () =>
              transitionTo(null, () => {
                setSelectedExamId(null);
                setSelectedSubjectKey(null);
                syncUrl(selectedCategory.slug, '', '');
              })
          : null,
    });
  }
  if (selectedExam) {
    breadcrumbs.push({
      key: `exam-${selectedExam.id}`,
      label: selectedExam.name,
      onClick:
        level > 3
          ? () =>
              transitionTo(null, () => {
                setSelectedSubjectKey(null);
                syncUrl(selectedCategory?.slug || '', selectedExam.slug, '');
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

  const activeSlotsMap =
    selectedExam && selectedSubject
      ? slotsIndex?.[selectedExam.id]?.[selectedSubject.id] || {}
      : {};
  const mockOneId =
    activeSlotsMap?.[1]?.id && Number(activeSlotsMap[1]?.questionCount || 0) > 0
      ? activeSlotsMap[1].id
      : null;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
              <Layers className="h-3.5 w-3.5" />
              2026 Verified Competitive Exam Explorer
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
              {selectedSubject
                ? `${selectedExam.name} — ${selectedSubject.name}`
                : selectedExam
                  ? `${selectedExam.name} — Select Subject`
                  : selectedCategory
                    ? `${selectedCategory.name} Examinations`
                    : 'Choose Your Examination Category'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {selectedSubject
                ? 'Pick any numbered mock test (#001 to #050) to launch Fullscreen CBT Mode.'
                : selectedExam
                  ? 'Select Full-Length Mocks or any subject section for 50 focused practice mocks.'
                  : selectedCategory
                    ? 'Verified 2026 exam patterns, negative marking, and duration details.'
                    : 'Drill down from Category → Exam → Subject → 50 Unlocked Mock Slots.'}
            </p>
          </div>

          {selectedExam && (
            <Link
              href={`/exams/${selectedExam.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#FF6B00]" />
              <span>View Exam Overview &amp; PYQs</span>
            </Link>
          )}
        </div>
      </div>

      {/* Breadcrumb Bar */}
      <ExplorerBreadcrumb
        items={breadcrumbs}
        onBack={level > 1 ? handleBack : null}
      />

      {/* LEVEL 1: ALL EXAM CATEGORIES */}
      {level === 1 && (
        <div
          key={`lvl1-${animSeq}`}
          className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-4 ${
            exitingPanel ? 'animate-explorer-out' : ''
          }`}
        >
          {categories.map((cat, idx) => {
            const Icon = getCategoryIcon(cat.slug);
            const cardKey = `cat-${cat.id}`;
            const isPicked = leavingKey === cardKey;
            const isDimmed = Boolean(leavingKey && !isPicked);
            const examNames = (cat.exams || []).map((e) => e.name);

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => goLevel2(cat)}
                style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
                className={`animate-explorer-in group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-150 ${
                  isPicked
                    ? 'scale-[1.02] border-[#FF6B00] bg-[#FFF7ED] shadow-md'
                    : isDimmed
                      ? 'scale-95 border-[#E2E8F0] bg-white opacity-0'
                      : 'border-[#E2E8F0] bg-white shadow-xs hover:border-[#FF6B00]/70 hover:bg-[#F3F8FF]/40 hover:shadow-md'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324] transition-colors group-hover:border-[#FF6B00]/40 group-hover:bg-[#FFF7ED] group-hover:text-[#FF6B00]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-[#F3F8FF] px-2.5 py-1 text-[11px] font-bold text-[#0E1324]">
                      {(cat.exams || []).length} Exams
                    </span>
                  </div>

                  <h2 className="mt-4 text-lg font-extrabold text-[#0E1324]">
                    {cat.name}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                    {examNames.join(' · ')}
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#FF6B00]">
                  <span>Explore Exams</span>
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* LEVEL 2: EXAMS INSIDE SELECTED CATEGORY */}
      {level === 2 && selectedCategory && (
        <div
          key={`lvl2-${selectedCategory.id}-${animSeq}`}
          className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${
            exitingPanel ? 'animate-explorer-out' : ''
          }`}
        >
          {(selectedCategory.exams || []).map((exam, idx) => {
            const cardKey = `exam-${exam.id}`;
            const isPicked = leavingKey === cardKey;
            const isDimmed = Boolean(leavingKey && !isPicked);
            const pills = getExamPatternPills(exam);
            const subjCount = (exam.subjects || []).length;

            return (
              <button
                key={exam.id}
                type="button"
                onClick={() => goLevel3(exam)}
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
                    <span className="rounded-full bg-[#FFF7ED] px-2.5 py-0.5 text-[11px] font-bold text-[#FF6B00]">
                      {selectedCategory.name}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {subjCount} Subjects + Full Mocks
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-extrabold text-[#0E1324]">
                    {exam.name}
                  </h2>

                  {pills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {pills.map((pill) => (
                        <span
                          key={pill}
                          className="rounded-lg border border-[#E2E8F0] bg-[#F3F8FF] px-2.5 py-1 text-[11px] font-bold text-[#0E1324]"
                        >
                          {pill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#FF6B00]">
                  <span>Select Subject</span>
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* LEVEL 3: SUBJECTS INSIDE SELECTED EXAM */}
      {level === 3 && selectedExam && (
        <div
          key={`lvl3-${selectedExam.id}-${animSeq}`}
          className={`space-y-4 ${exitingPanel ? 'animate-explorer-out' : ''}`}
        >
          {/* Exam 2026 Pattern Strip */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-[#F3F8FF] px-4 py-3">
            <span className="text-xs font-extrabold uppercase tracking-wide text-[#0E1324]">
              2026 Verified Pattern:
            </span>
            {getExamPatternPills(selectedExam).map((pill) => (
              <span
                key={pill}
                className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-bold text-[#0E1324]"
              >
                {pill}
              </span>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* Full-Length Mocks Card */}
            {(() => {
              const cardKey = 'subj-full';
              const isPicked = leavingKey === cardKey;
              const isDimmed = Boolean(leavingKey && !isPicked);
              const fullSlots = slotsIndex?.[selectedExam.id]?.full || {};
              const readyCount = Object.values(fullSlots).filter(
                (m) => Number(m?.questionCount || 0) > 0
              ).length;

              return (
                <button
                  type="button"
                  onClick={() => goLevel4('full', 'full')}
                  style={{ animationDelay: '0ms' }}
                  className={`animate-explorer-in group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-150 ${
                    isPicked
                      ? 'scale-[1.02] border-[#FF6B00] bg-[#FFF7ED] shadow-md'
                      : isDimmed
                        ? 'scale-95 border-[#E2E8F0] bg-white opacity-0'
                        : 'border-[#FF6B00]/40 bg-[#FFF7ED]/40 shadow-xs hover:border-[#FF6B00] hover:bg-white hover:shadow-md'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#FF6B00] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        Complete Paper
                      </span>
                      <span className="text-[11px] font-bold text-slate-600">
                        {readyCount > 0 ? `${readyCount} / 50 Ready` : '50 Slots'}
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-extrabold text-[#0E1324]">
                      Full-Length Mocks
                    </h3>
                    <p className="mt-1 text-xs text-slate-600">
                      Complete exam simulation across all sections (#001 – #050)
                    </p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#FF6B00]">
                    <span>Open 50 Mock Slots</span>
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })()}

            {/* Individual Exam Subjects */}
            {(selectedExam.subjects || []).map((subj, idx) => {
              const cardKey = `subj-${subj.id}`;
              const isPicked = leavingKey === cardKey;
              const isDimmed = Boolean(leavingKey && !isPicked);
              const subjSlots = slotsIndex?.[selectedExam.id]?.[subj.id] || {};
              const readyCount = Object.values(subjSlots).filter(
                (m) => Number(m?.questionCount || 0) > 0
              ).length;

              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => goLevel4(subj.id, subj.slug)}
                  style={{
                    animationDelay: `${Math.min((idx + 1) * 25, 220)}ms`,
                  }}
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
                      <span className="rounded-full bg-[#F3F8FF] px-2.5 py-0.5 text-[11px] font-bold text-[#0E1324]">
                        Subject Mocks
                      </span>
                      <span className="text-[11px] font-bold text-slate-500">
                        {readyCount > 0 ? `${readyCount} / 50 Ready` : '50 Slots'}
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-extrabold text-[#0E1324]">
                      {subj.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {subj.question_count} Qs · {subj.max_marks} Marks Pattern
                    </p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#FF6B00]">
                    <span>Open 50 Mock Slots</span>
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* LEVEL 4: 50 NUMBERED MOCK SLOTS (#001 TO #050) */}
      {level === 4 && selectedExam && selectedSubject && (
        <div
          key={`lvl4-${selectedExam.id}-${selectedSubject.id}-${animSeq}`}
          className={exitingPanel ? 'animate-explorer-out' : ''}
        >
          <MockSlotList
            titlePrefix={`${selectedExam.name} — ${selectedSubject.name}`}
            defaultMetaText={`${selectedSubject.question_count} Qs · ${selectedSubject.max_marks} Marks · ${
              selectedExam.pattern_json?.negative_label ||
              (Number(selectedExam.pattern_json?.negative_marks || 0) === 0
                ? 'No Negative'
                : `-${selectedExam.pattern_json?.negative_marks} Negative`)
            }`}
            slotsByNumber={activeSlotsMap}
            onOpenEmptySlot={(slotNum) => setEmptyModalSlot(slotNum)}
          />
        </div>
      )}

      <EmptySlotPromptModal
        slotNumber={emptyModalSlot}
        slotLabel={
          selectedExam && selectedSubject
            ? `${selectedExam.name} — ${selectedSubject.name}`
            : ''
        }
        mockOneId={mockOneId}
        practiceHref={
          selectedExam ? `/practice?exam=${selectedExam.id}` : '/practice'
        }
        onClose={() => setEmptyModalSlot(null)}
      />
    </div>
  );
}
