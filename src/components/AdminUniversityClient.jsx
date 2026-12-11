'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  GraduationCap,
  Layers,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import AdminField from '@/components/AdminField';
import AdminSlotQuestionStudio from '@/components/AdminSlotQuestionStudio';

export default function AdminUniversityClient({
  initialCourses = [],
  initialSlotsIndex = {},
  initialTheoryBySubjectId = {},
}) {
  const [selectedCourseId, setSelectedCourseId] = useState(
    initialCourses[0]?.id || ''
  );

  const selectedCourse = useMemo(
    () => initialCourses.find((c) => c.id === selectedCourseId) || null,
    [initialCourses, selectedCourseId]
  );

  const [selectedSemId, setSelectedSemId] = useState(
    initialCourses[0]?.semesters?.[0]?.id || ''
  );

  const selectedSemester = useMemo(() => {
    if (!selectedCourse) return null;
    return (
      selectedCourse.semesters?.find((s) => s.id === selectedSemId) ||
      selectedCourse.semesters?.[0] ||
      null
    );
  }, [selectedCourse, selectedSemId]);

  const [selectedSubjId, setSelectedSubjId] = useState(
    initialCourses[0]?.semesters?.[0]?.subjects?.[0]?.id || ''
  );

  const selectedSubject = useMemo(() => {
    if (!selectedSemester) return null;
    return (
      selectedSemester.subjects?.find((s) => s.id === selectedSubjId) ||
      selectedSemester.subjects?.[0] ||
      null
    );
  }, [selectedSemester, selectedSubjId]);

  const [slotsIndex, setSlotsIndex] = useState(initialSlotsIndex);
  const [theoryBySubjectId, setTheoryBySubjectId] = useState(
    initialTheoryBySubjectId
  );

  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Odd-Semester Theory Question Form State
  const [editingTheoryId, setEditingTheoryId] = useState(null);
  const [unitName, setUnitName] = useState('Unit 1');
  const [qType, setQType] = useState('long');
  const [theoryQEn, setTheoryQEn] = useState('');
  const [theoryAnsEn, setTheoryAnsEn] = useState('');
  const [isExpected, setIsExpected] = useState(true);
  const [savingTheory, setSavingTheory] = useState(false);

  function notify(msg, isError = false) {
    if (isError) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  }

  function handleCourseChange(courseId) {
    setSelectedCourseId(courseId);
    const course = initialCourses.find((c) => c.id === courseId);
    const firstSem = course?.semesters?.[0] || null;
    setSelectedSemId(firstSem?.id || '');
    setSelectedSubjId(firstSem?.subjects?.[0]?.id || '');
    setEditingTheoryId(null);
  }

  function handleSemesterChange(semId) {
    setSelectedSemId(semId);
    const sem = selectedCourse?.semesters?.find((s) => s.id === semId);
    setSelectedSubjId(sem?.subjects?.[0]?.id || '');
    setEditingTheoryId(null);
  }

  function handleSlotTestUpdated(slotNum, testObj, qCount) {
    if (!selectedSubject) return;
    setSlotsIndex((prev) => ({
      ...prev,
      [selectedSubject.id]: {
        ...(prev[selectedSubject.id] || {}),
        [slotNum]: { ...testObj, questionCount: qCount },
      },
    }));
  }

  const currentTheoryList = selectedSubject
    ? theoryBySubjectId[selectedSubject.id] || []
    : [];

  function resetTheoryForm() {
    setEditingTheoryId(null);
    setUnitName('Unit 1');
    setQType('long');
    setTheoryQEn('');
    setTheoryAnsEn('');
    setIsExpected(true);
  }

  function startEditTheory(item) {
    setEditingTheoryId(item.id);
    setUnitName(item.unit_name || 'Unit 1');
    setQType(item.question_type || 'long');
    setTheoryQEn(item.question_en || '');
    setTheoryAnsEn(item.model_answer_en || '');
    setIsExpected(item.is_expected !== false);
  }

  async function handleSaveTheory(e) {
    e.preventDefault();
    if (!selectedSubject) return;
    setSavingTheory(true);
    try {
      const payload = {
        university_subject_id: selectedSubject.id,
        unit_name: unitName.trim() || 'Unit 1',
        question_type: qType,
        question_en: theoryQEn.trim(),
        model_answer_en: theoryAnsEn.trim() || null,
        is_expected: isExpected,
        sort_order: currentTheoryList.length + 1,
      };

      const res = await fetch('/api/admin/university', {
        method: editingTheoryId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'theory_question',
          ...(editingTheoryId ? { id: editingTheoryId } : {}),
          payload,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.theoryQuestion) {
        notify(data?.error || 'Could not save theory question.', true);
        return;
      }

      setTheoryBySubjectId((prev) => {
        const list = prev[selectedSubject.id] || [];
        return {
          ...prev,
          [selectedSubject.id]: editingTheoryId
            ? list.map((it) =>
                it.id === editingTheoryId ? data.theoryQuestion : it
              )
            : [...list, data.theoryQuestion],
        };
      });
      notify(
        editingTheoryId
          ? 'Updated expected theory question.'
          : 'Added expected theory question.'
      );
      resetTheoryForm();
    } finally {
      setSavingTheory(false);
    }
  }

  async function handleDeleteTheory(item) {
    if (!selectedSubject || !window.confirm('Delete this theory question?')) return;
    const res = await fetch(
      `/api/admin/university?kind=theory_question&id=${encodeURIComponent(item.id)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      setTheoryBySubjectId((prev) => ({
        ...prev,
        [selectedSubject.id]: (prev[selectedSubject.id] || []).filter(
          (x) => x.id !== item.id
        ),
      }));
      if (editingTheoryId === item.id) resetTheoryForm();
      notify('Deleted theory question.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
          <GraduationCap className="h-3.5 w-3.5" />
          NEP-2020 University Studio
        </span>
        <h1 className="mt-2 text-2xl font-extrabold text-[#0E1324]">
          University Courses &amp; Semester Manager
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Drill down: Course → Semester (Odd Theory / Even MCQ) → Subject → Slots #001–#050 or Expected Theory Q&amp;A.
        </p>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* 3-Step Course -> Semester -> Subject Drill-Down Selector */}
      <div className="grid gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:grid-cols-3">
        <AdminField label="1. Select Course" required>
          <select
            value={selectedCourse?.id || ''}
            onChange={(e) => handleCourseChange(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-bold text-[#0E1324]"
          >
            {initialCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </AdminField>

        <AdminField label="2. Select Semester" required>
          <select
            value={selectedSemester?.id || ''}
            onChange={(e) => handleSemesterChange(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-bold text-[#0E1324]"
          >
            {(selectedCourse?.semesters || []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </AdminField>

        <AdminField label="3. Select Subject" required>
          <select
            value={selectedSubject?.id || ''}
            onChange={(e) => {
              setSelectedSubjId(e.target.value);
              resetTheoryForm();
            }}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-bold text-[#0E1324]"
          >
            {(selectedSemester?.subjects || []).map((subj) => (
              <option key={subj.id} value={subj.id}>
                {subj.name}
              </option>
            ))}
          </select>
        </AdminField>
      </div>

      {selectedSemester && selectedSubject && (
        selectedSemester.exam_mode === 'mcq' ? (
          <AdminSlotQuestionStudio
            key={`uni-${selectedSubject.id}`}
            apiBase="/api/admin/university"
            scopeKey={`uni-${selectedSubject.id}`}
            slotContextPayload={{ universitySubjectId: selectedSubject.id }}
            defaultTitlePrefix={`${selectedCourse.name} ${selectedSubject.name}`}
            defaultSectionName={selectedSubject.name}
            defaultDuration={90}
            defaultPositiveMarks={1}
            defaultNegativeMarks={0}
            slotsByNumber={slotsIndex[selectedSubject.id] || {}}
            onSlotTestUpdated={handleSlotTestUpdated}
            onNotify={notify}
          />
        ) : (
          <div className="space-y-6">
            {/* Odd Theory Question Form */}
            <form
              onSubmit={handleSaveTheory}
              className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs"
            >
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] px-2.5 py-0.5 text-[11px] font-bold text-[#FF6B00]">
                    <Layers className="h-3 w-3" /> Odd Semester Theory Mode
                  </span>
                  <h2 className="mt-1.5 text-base font-extrabold text-[#0E1324]">
                    {editingTheoryId
                      ? 'Edit Expected Theory Question'
                      : `Add Expected Theory Question (${selectedSubject.name})`}
                  </h2>
                </div>
                {editingTheoryId && (
                  <button
                    type="button"
                    onClick={resetTheoryForm}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0E1324]"
                  >
                    <X className="h-3.5 w-3.5" /> Cancel
                  </button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <AdminField label="Unit Name" required>
                  <input
                    type="text"
                    required
                    value={unitName}
                    onChange={(e) => setUnitName(e.target.value)}
                    placeholder="e.g. Unit 1"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm font-semibold text-[#0E1324]"
                  />
                </AdminField>

                <AdminField label="Answer Type" required>
                  <select
                    value={qType}
                    onChange={(e) => setQType(e.target.value)}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm font-bold text-[#0E1324]"
                  >
                    <option value="long">Long Answer</option>
                    <option value="short">Short Answer</option>
                  </select>
                </AdminField>

                <AdminField label="Priority Flag">
                  <label className="flex h-[38px] cursor-pointer items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-bold text-[#0E1324]">
                    <input
                      type="checkbox"
                      checked={isExpected}
                      onChange={(e) => setIsExpected(e.target.checked)}
                      className="h-4 w-4 accent-[#FF6B00]"
                    />
                    <span>Most Expected</span>
                  </label>
                </AdminField>
              </div>

              <AdminField label="Theory Question Statement" required>
                <textarea
                  required
                  rows={2}
                  value={theoryQEn}
                  onChange={(e) => setTheoryQEn(e.target.value)}
                  placeholder="Enter expected university exam question..."
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324]"
                />
              </AdminField>

              <AdminField label="Model Answer / Key Points">
                <textarea
                  rows={4}
                  value={theoryAnsEn}
                  onChange={(e) => setTheoryAnsEn(e.target.value)}
                  placeholder="Enter structured model answer or bulleted outline..."
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324]"
                />
              </AdminField>

              <button
                type="submit"
                disabled={savingTheory}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                <span>
                  {savingTheory
                    ? 'Saving...'
                    : editingTheoryId
                      ? 'Update Theory Question'
                      : 'Add Theory Question'}
                </span>
              </button>
            </form>

            {/* Theory Questions List */}
            <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
              <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0E1324]">
                  {selectedSubject.name} Expected Theory Questions (
                  {currentTheoryList.length})
                </h3>
              </div>
              {currentTheoryList.length === 0 ? (
                <p className="p-6 text-xs text-slate-500">
                  No expected theory questions added for {selectedSubject.name} yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {currentTheoryList.map((tq) => (
                    <div
                      key={tq.id}
                      className="flex flex-wrap items-start justify-between gap-3 px-5 py-4"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                          <span className="rounded bg-[#F3F8FF] px-2 py-0.5 text-[#0E1324]">
                            {tq.unit_name || 'Unit 1'}
                          </span>
                          <span className="rounded bg-[#FFF7ED] px-2 py-0.5 uppercase text-[#FF6B00]">
                            {tq.question_type || 'long'}
                          </span>
                          {tq.is_expected && (
                            <span className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-700">
                              Most Expected
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-bold text-[#0E1324]">
                          {tq.question_en}
                        </p>
                        {tq.model_answer_en && (
                          <p className="line-clamp-2 text-xs text-slate-500">
                            {tq.model_answer_en}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditTheory(tq)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
                        >
                          <Edit3 className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTheory(tq)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}
