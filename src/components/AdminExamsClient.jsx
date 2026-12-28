'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ChevronRight,
  Edit3,
  FolderPlus,
  FolderTree,
  Lock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import AdminField from '@/components/AdminField';

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function AdminExamsClient({
  initialCategories = [],
  initialExams = [],
  initialSubjects = [],
}) {
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories);
  const [exams, setExams] = useState(initialExams);
  const [subjects, setSubjects] = useState(initialSubjects);

  // Strict Parent-Child Selection State
  const [selectedCatId, setSelectedCatId] = useState(initialCategories[0]?.id || '');
  const [selectedExamId, setSelectedExamId] = useState(
    initialExams.find((ex) => ex.category_id === initialCategories[0]?.id)?.id || ''
  );

  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busyId, setBusyId] = useState('');

  // Category Form
  const [editingCatId, setEditingCatId] = useState(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catSlugTouched, setCatSlugTouched] = useState(false);
  const [catOrder, setCatOrder] = useState(initialCategories.length + 1);

  // Exam Form
  const [editingExamId, setEditingExamId] = useState(null);
  const [examName, setExamName] = useState('');
  const [examSlug, setExamSlug] = useState('');
  const [examSlugTouched, setExamSlugTouched] = useState(false);
  const [examDesc, setExamDesc] = useState('');
  const [officialSourceUrl, setOfficialSourceUrl] = useState('');
  const [stagesText, setStagesText] = useState('Tier-1 (Prelims), Tier-2 (Mains)');
  const [patternSummary, setPatternSummary] = useState('');
  const [syllabusInput, setSyllabusInput] = useState('[]');
  const [examActive, setExamActive] = useState(true);
  const [showAdvancedExam, setShowAdvancedExam] = useState(false);

  // Subject Form
  const [editingSubjId, setEditingSubjId] = useState(null);
  const [subjName, setSubjName] = useState('');
  const [subjSlug, setSubjSlug] = useState('');
  const [subjSlugTouched, setSubjSlugTouched] = useState(false);
  const [subjQuestions, setSubjQuestions] = useState(25);
  const [subjMarks, setSubjMarks] = useState(50);
  const [subjOrder, setSubjOrder] = useState(1);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === selectedCatId) || null,
    [categories, selectedCatId]
  );

  const examsInCategory = useMemo(
    () =>
      selectedCategory
        ? exams.filter((e) => e.category_id === selectedCategory.id)
        : [],
    [exams, selectedCategory]
  );

  const selectedExam = useMemo(
    () => examsInCategory.find((e) => e.id === selectedExamId) || null,
    [examsInCategory, selectedExamId]
  );

  const subjectsInExam = useMemo(
    () =>
      selectedExam
        ? subjects.filter((s) => s.exam_id === selectedExam.id)
        : [],
    [subjects, selectedExam]
  );

  function notify(msg, isError = false) {
    if (isError) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  }

  function handleSelectCategory(catId) {
    setSelectedCatId(catId);
    const firstExam = exams.find((e) => e.category_id === catId);
    setSelectedExamId(firstExam?.id || '');
    resetExamForm();
    resetSubjectForm(1);
  }

  function handleSelectExam(examId) {
    setSelectedExamId(examId);
    const count = subjects.filter((s) => s.exam_id === examId).length;
    resetSubjectForm(count + 1);
  }

  // Category CRUD
  function resetCategoryForm() {
    setEditingCatId(null);
    setCatName('');
    setCatSlug('');
    setCatSlugTouched(false);
    setCatOrder(categories.length + 1);
  }

  function startEditCategory(cat) {
    setEditingCatId(cat.id);
    setCatName(cat.name || '');
    setCatSlug(cat.slug || '');
    setCatSlugTouched(true);
    setCatOrder(cat.display_order || 1);
  }

  async function handleSaveCategory(e) {
    e.preventDefault();
    const cleanName = catName.trim();
    const cleanSlug = slugify(catSlug || cleanName);
    if (!cleanName || !cleanSlug) {
      notify('Category name and valid URL slug are required.', true);
      return;
    }

    setBusyId('cat');
    try {
      const res = await fetch('/api/admin/exams', {
        method: editingCatId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'category',
          ...(editingCatId ? { id: editingCatId } : {}),
          payload: {
            name: cleanName,
            slug: cleanSlug,
            display_order: Math.max(1, Number(catOrder) || 1),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.category) {
        notify(data?.error || 'Could not save category.', true);
        return;
      }

      if (editingCatId) {
        setCategories((prev) =>
          prev.map((c) => (c.id === editingCatId ? data.category : c))
        );
        notify(`Updated category "${data.category.name}".`);
      } else {
        setCategories((prev) => [...prev, data.category]);
        setSelectedCatId(data.category.id);
        setSelectedExamId('');
        notify(`Created category "${data.category.name}".`);
      }
      resetCategoryForm();
      router.refresh();
    } finally {
      setBusyId('');
    }
  }

  async function handleDeleteCategory(cat) {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    setBusyId(cat.id);
    try {
      const res = await fetch(
        `/api/admin/exams?kind=category&id=${encodeURIComponent(cat.id)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Could not delete category.', true);
        return;
      }
      const nextCats = categories.filter((c) => c.id !== cat.id);
      setCategories(nextCats);
      if (selectedCatId === cat.id) {
        const fallbackCat = nextCats[0]?.id || '';
        setSelectedCatId(fallbackCat);
        setSelectedExamId(exams.find((e) => e.category_id === fallbackCat)?.id || '');
      }
      if (editingCatId === cat.id) resetCategoryForm();
      notify(`Deleted category "${cat.name}".`);
      router.refresh();
    } finally {
      setBusyId('');
    }
  }

  // Exam CRUD
  function resetExamForm() {
    setEditingExamId(null);
    setExamName('');
    setExamSlug('');
    setExamSlugTouched(false);
    setExamDesc('');
    setOfficialSourceUrl('');
    setStagesText('Tier-1 (Prelims), Tier-2 (Mains)');
    setPatternSummary('');
    setSyllabusInput('[]');
    setExamActive(true);
    setShowAdvancedExam(false);
  }

  function startEditExam(exam) {
    setSelectedCatId(exam.category_id);
    setSelectedExamId(exam.id);
    setEditingExamId(exam.id);
    setExamName(exam.name || '');
    setExamSlug(exam.slug || '');
    setExamSlugTouched(true);
    setExamDesc(exam.description || '');
    setOfficialSourceUrl(exam.official_source_url || '');
    setStagesText(
      Array.isArray(exam.stages_json) && exam.stages_json.length > 0
        ? exam.stages_json.join(', ')
        : ''
    );
    setPatternSummary(
      exam.pattern_json?.summary ||
        (exam.pattern_json && Object.keys(exam.pattern_json).length > 0
          ? JSON.stringify(exam.pattern_json)
          : '')
    );
    setSyllabusInput(
      Array.isArray(exam.syllabus_json) && exam.syllabus_json.length > 0
        ? JSON.stringify(exam.syllabus_json, null, 2)
        : '[]'
    );
    setExamActive(exam.is_active !== false);
    setShowAdvancedExam(true);
  }

  async function handleSaveExam(e) {
    e.preventDefault();
    if (!selectedCategory) {
      notify('Select or create a valid Category first.', true);
      return;
    }
    const cleanName = examName.trim();
    const cleanSlug = slugify(examSlug || cleanName);
    if (!cleanName || !cleanSlug) {
      notify('Exam name and valid URL slug are required.', true);
      return;
    }

    let parsedSyllabus = [];
    if (syllabusInput.trim()) {
      try {
        const tmp = JSON.parse(syllabusInput);
        if (!Array.isArray(tmp)) throw new Error('Syllabus JSON must be an array.');
        parsedSyllabus = tmp;
      } catch (err) {
        notify(`Invalid Syllabus JSON: ${err.message}`, true);
        return;
      }
    }

    let parsedPattern = {};
    if (patternSummary.trim().startsWith('{')) {
      try {
        parsedPattern = JSON.parse(patternSummary);
      } catch {
        notify('Invalid Pattern JSON syntax.', true);
        return;
      }
    } else if (patternSummary.trim()) {
      parsedPattern = { summary: patternSummary.trim() };
    }

    const stagesJson = stagesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setBusyId('exam');
    try {
      const res = await fetch('/api/admin/exams', {
        method: editingExamId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'exam',
          ...(editingExamId ? { id: editingExamId } : {}),
          payload: {
            category_id: selectedCategory.id,
            name: cleanName,
            slug: cleanSlug,
            description: examDesc,
            official_source_url: officialSourceUrl,
            stages_json: stagesJson,
            pattern_json: parsedPattern,
            syllabus_json: parsedSyllabus,
            is_active: examActive,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.exam) {
        notify(data?.error || 'Could not save exam.', true);
        return;
      }

      if (editingExamId) {
        setExams((prev) => prev.map((x) => (x.id === editingExamId ? data.exam : x)));
        notify(`Updated exam "${data.exam.name}".`);
      } else {
        setExams((prev) => [...prev, data.exam]);
        setSelectedExamId(data.exam.id);
        notify(`Created exam "${data.exam.name}" under ${selectedCategory.name}.`);
      }
      resetExamForm();
      router.refresh();
    } finally {
      setBusyId('');
    }
  }

  async function handleDeleteExam(exam) {
    if (!window.confirm(`Delete exam "${exam.name}"?`)) return;
    setBusyId(exam.id);
    try {
      const res = await fetch(
        `/api/admin/exams?kind=exam&id=${encodeURIComponent(exam.id)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Could not delete exam.', true);
        return;
      }
      const nextExams = exams.filter((x) => x.id !== exam.id);
      setExams(nextExams);
      if (selectedExamId === exam.id) {
        setSelectedExamId(
          nextExams.find((x) => x.category_id === selectedCatId)?.id || ''
        );
      }
      if (editingExamId === exam.id) resetExamForm();
      notify(`Deleted exam "${exam.name}".`);
      router.refresh();
    } finally {
      setBusyId('');
    }
  }

  // Subject CRUD
  function resetSubjectForm(nextOrder = subjectsInExam.length + 1) {
    setEditingSubjId(null);
    setSubjName('');
    setSubjSlug('');
    setSubjSlugTouched(false);
    setSubjQuestions(25);
    setSubjMarks(50);
    setSubjOrder(Math.max(1, nextOrder));
  }

  function startEditSubject(subj) {
    setEditingSubjId(subj.id);
    setSubjName(subj.name || '');
    setSubjSlug(subj.slug || '');
    setSubjSlugTouched(true);
    setSubjQuestions(subj.question_count ?? 25);
    setSubjMarks(subj.max_marks ?? 50);
    setSubjOrder(subj.sort_order ?? 1);
  }

  async function handleSaveSubject(e) {
    e.preventDefault();
    if (!selectedExam) {
      notify('Select or create a valid Exam under a Category first.', true);
      return;
    }
    const cleanName = subjName.trim();
    const cleanSlug = slugify(subjSlug || cleanName);
    if (!cleanName || !cleanSlug) {
      notify('Subject name and valid URL slug are required.', true);
      return;
    }

    setBusyId('subj');
    try {
      const res = await fetch('/api/admin/exams', {
        method: editingSubjId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'subject',
          ...(editingSubjId ? { id: editingSubjId } : {}),
          payload: {
            exam_id: selectedExam.id,
            name: cleanName,
            slug: cleanSlug,
            question_count: Math.max(0, Number(subjQuestions) || 25),
            max_marks: Math.max(0, Number(subjMarks) || 50),
            sort_order: Math.max(1, Number(subjOrder) || 1),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.subject) {
        notify(data?.error || 'Could not save subject.', true);
        return;
      }

      if (editingSubjId) {
        setSubjects((prev) =>
          prev.map((s) => (s.id === editingSubjId ? data.subject : s))
        );
        notify(`Updated subject "${data.subject.name}".`);
        resetSubjectForm(subjectsInExam.length + 1);
      } else {
        setSubjects((prev) => [...prev, data.subject]);
        notify(`Added subject "${data.subject.name}" to ${selectedExam.name}.`);
        resetSubjectForm(subjectsInExam.length + 2);
      }
      router.refresh();
    } finally {
      setBusyId('');
    }
  }

  async function handleDeleteSubject(subj) {
    if (!window.confirm(`Delete subject "${subj.name}"?`)) return;
    setBusyId(subj.id);
    try {
      const res = await fetch(
        `/api/admin/exams?kind=subject&id=${encodeURIComponent(subj.id)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Could not delete subject.', true);
        return;
      }
      setSubjects((prev) => prev.filter((s) => s.id !== subj.id));
      if (editingSubjId === subj.id) resetSubjectForm();
      notify(`Deleted subject "${subj.name}".`);
      router.refresh();
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#0E1324]">
          <FolderTree className="h-6 w-6 text-[#FF6B00]" />
          <span>Exam Hierarchy Manager</span>
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Strict parent-child flow: <strong>1. Category</strong> → <strong>2. Exam</strong> → <strong>3. Subject</strong>. No orphan exams or blank slugs allowed.
        </p>
      </div>

      {/* Active Path Strip */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-semibold shadow-xs">
        <span className="rounded bg-[#FFF3EB] px-2.5 py-1 text-[#C2410C]">
          1. {selectedCategory?.name || 'No Category'}
        </span>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="rounded bg-[#F3F8FF] px-2.5 py-1 text-[#0E1324]">
          2. {selectedExam?.name || 'Select / Add Exam'}
        </span>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="rounded bg-slate-100 px-2.5 py-1 text-slate-700">
          3. {subjectsInExam.length} Subject(s)
        </span>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* 3-Step Unified Grid */}
      <div className="grid gap-5 xl:grid-cols-3">
        {/* STEP 1: CATEGORIES */}
        <section className="flex flex-col rounded-lg border border-[#E2E8F0] bg-white shadow-xs">
          <div className="border-b border-[#E2E8F0] px-4 py-3">
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#0E1324]">
              <FolderPlus className="h-4 w-4 text-[#FF6B00]" />
              <span>1. Categories ({categories.length})</span>
            </h2>
          </div>

          <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
            {categories.length === 0 ? (
              <p className="p-4 text-xs text-slate-400">No categories yet. Add your first category below.</p>
            ) : (
              categories.map((cat) => {
                const selected = cat.id === selectedCategory?.id;
                const examCount = exams.filter((e) => e.category_id === cat.id).length;
                return (
                  <div
                    key={cat.id}
                    className={`flex items-center justify-between gap-2 px-4 py-2.5 text-xs ${
                      selected ? 'bg-[#FFF7ED]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectCategory(cat.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className={`truncate font-bold ${selected ? 'text-[#FF6B00]' : 'text-[#0E1324]'}`}>
                        {cat.name}
                      </p>
                      <p className="font-mono text-[10px] text-slate-500">
                        /{cat.slug} • {examCount} exam(s) • #{cat.display_order}
                      </p>
                    </button>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEditCategory(cat)}
                        className="rounded border border-[#E2E8F0] bg-white p-1 text-slate-600 hover:border-[#FF6B00]"
                        title="Edit category"
                      >
                        <Edit3 className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === cat.id}
                        onClick={() => handleDeleteCategory(cat)}
                        className="rounded border border-rose-200 bg-rose-50 p-1 text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                        title="Delete category"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSaveCategory} className="mt-auto space-y-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase text-slate-600">
                {editingCatId ? 'Edit Category' : 'Add Category'}
              </p>
              {editingCatId && (
                <button type="button" onClick={resetCategoryForm} className="inline-flex items-center gap-0.5 text-[11px] text-slate-500 hover:text-[#0E1324]">
                  <X className="h-3 w-3" /> Cancel
                </button>
              )}
            </div>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => {
                const v = e.target.value;
                setCatName(v);
                if (!catSlugTouched) setCatSlug(slugify(v));
              }}
              placeholder="Name (e.g. SSC)"
              className="w-full rounded border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs text-[#0E1324]"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={catSlug}
                onChange={(e) => {
                  setCatSlugTouched(true);
                  setCatSlug(slugify(e.target.value));
                }}
                placeholder="slug"
                className="col-span-2 rounded border border-[#E2E8F0] bg-white px-3 py-1.5 font-mono text-[11px]"
              />
              <input
                type="number"
                min={1}
                value={catOrder}
                onChange={(e) => setCatOrder(e.target.value)}
                title="Display order"
                className="rounded border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-bold"
              />
            </div>
            <button
              type="submit"
              disabled={busyId === 'cat'}
              className="w-full rounded bg-[#0E1324] px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {editingCatId ? 'Update Category' : 'Create Category'}
            </button>
          </form>
        </section>

        {/* STEP 2: EXAMS (STRICTLY INSIDE SELECTED CATEGORY) */}
        <section className="flex flex-col rounded-lg border border-[#E2E8F0] bg-white shadow-xs">
          <div className="border-b border-[#E2E8F0] px-4 py-3">
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#0E1324]">
              <Plus className="h-4 w-4 text-[#FF6B00]" />
              <span>2. Exams ({examsInCategory.length})</span>
            </h2>
          </div>

          <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
            {!selectedCategory ? (
              <p className="flex items-center gap-1.5 p-4 text-xs text-slate-400">
                <Lock className="h-3.5 w-3.5" /> Select or create a Category first.
              </p>
            ) : examsInCategory.length === 0 ? (
              <p className="p-4 text-xs text-slate-400">
                No exams under {selectedCategory.name} yet. Add one below.
              </p>
            ) : (
              examsInCategory.map((exam) => {
                const selected = exam.id === selectedExam?.id;
                const subjCount = subjects.filter((s) => s.exam_id === exam.id).length;
                return (
                  <div
                    key={exam.id}
                    className={`flex items-center justify-between gap-2 px-4 py-2.5 text-xs ${
                      selected ? 'bg-[#FFF7ED]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectExam(exam.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-1.5">
                        <p className={`truncate font-bold ${selected ? 'text-[#FF6B00]' : 'text-[#0E1324]'}`}>
                          {exam.name}
                        </p>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                            exam.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {exam.is_active ? 'Active' : 'Hidden'}
                        </span>
                      </div>
                      <p className="font-mono text-[10px] text-slate-500">
                        /{exam.slug} • {subjCount} subject(s)
                      </p>
                    </button>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEditExam(exam)}
                        className="rounded border border-[#E2E8F0] bg-white p-1 text-slate-600 hover:border-[#FF6B00]"
                        title="Edit exam"
                      >
                        <Edit3 className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === exam.id}
                        onClick={() => handleDeleteExam(exam)}
                        className="rounded border border-rose-200 bg-rose-50 p-1 text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                        title="Delete exam"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSaveExam} className="mt-auto space-y-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase text-slate-600">
                {editingExamId ? 'Edit Exam' : `Add Exam in ${selectedCategory?.name || '—'}`}
              </p>
              {editingExamId && (
                <button type="button" onClick={resetExamForm} className="inline-flex items-center gap-0.5 text-[11px] text-slate-500 hover:text-[#0E1324]">
                  <X className="h-3 w-3" /> Cancel
                </button>
              )}
            </div>
            <input
              type="text"
              required
              disabled={!selectedCategory}
              value={examName}
              onChange={(e) => {
                const v = e.target.value;
                setExamName(v);
                if (!examSlugTouched) setExamSlug(slugify(v));
              }}
              placeholder="Exam Name (e.g. SSC CGL)"
              className="w-full rounded border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs disabled:opacity-60"
            />
            <input
              type="text"
              required
              disabled={!selectedCategory}
              value={examSlug}
              onChange={(e) => {
                setExamSlugTouched(true);
                setExamSlug(slugify(e.target.value));
              }}
              placeholder="url-slug (e.g. ssc-cgl)"
              className="w-full rounded border border-[#E2E8F0] bg-white px-3 py-1.5 font-mono text-[11px] disabled:opacity-60"
            />
            <div className="flex items-center justify-between text-[11px]">
              <label className="flex items-center gap-1.5 font-semibold text-slate-600">
                <input
                  type="checkbox"
                  disabled={!selectedCategory}
                  checked={examActive}
                  onChange={(e) => setExamActive(e.target.checked)}
                  className="accent-[#FF6B00]"
                />
                <span>Active</span>
              </label>
              <button
                type="button"
                onClick={() => setShowAdvancedExam((prev) => !prev)}
                className="font-semibold text-[#FF6B00] hover:underline"
              >
                {showAdvancedExam ? 'Hide Details' : 'Metadata / Pattern'}
              </button>
            </div>
            {showAdvancedExam && (
              <div className="space-y-2 rounded border border-[#E2E8F0] bg-white p-2.5">
                <input
                  type="text"
                  value={examDesc}
                  onChange={(e) => setExamDesc(e.target.value)}
                  placeholder="Short description"
                  className="w-full rounded border border-[#E2E8F0] px-2.5 py-1 text-[11px]"
                />
                <input
                  type="url"
                  value={officialSourceUrl}
                  onChange={(e) => setOfficialSourceUrl(e.target.value)}
                  placeholder="Official URL (https://...)"
                  className="w-full rounded border border-[#E2E8F0] px-2.5 py-1 text-[11px]"
                />
                <input
                  type="text"
                  value={stagesText}
                  onChange={(e) => setStagesText(e.target.value)}
                  placeholder="Stages (comma separated)"
                  className="w-full rounded border border-[#E2E8F0] px-2.5 py-1 text-[11px]"
                />
                <input
                  type="text"
                  value={patternSummary}
                  onChange={(e) => setPatternSummary(e.target.value)}
                  placeholder="Pattern summary or JSON"
                  className="w-full rounded border border-[#E2E8F0] px-2.5 py-1 text-[11px]"
                />
                <AdminField label="Syllabus JSON">
                  <textarea
                    rows={2}
                    value={syllabusInput}
                    onChange={(e) => setSyllabusInput(e.target.value)}
                    className="w-full rounded border border-[#E2E8F0] p-1.5 font-mono text-[10px]"
                  />
                </AdminField>
              </div>
            )}
            <button
              type="submit"
              disabled={!selectedCategory || busyId === 'exam'}
              className="w-full rounded bg-[#FF6B00] px-3 py-2 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-50"
            >
              {editingExamId ? 'Update Exam' : 'Create Exam'}
            </button>
          </form>
        </section>

        {/* STEP 3: SUBJECTS (STRICTLY INSIDE SELECTED EXAM) */}
        <section className="flex flex-col rounded-lg border border-[#E2E8F0] bg-white shadow-xs">
          <div className="border-b border-[#E2E8F0] px-4 py-3">
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#0E1324]">
              <FolderTree className="h-4 w-4 text-[#FF6B00]" />
              <span>3. Subjects ({subjectsInExam.length})</span>
            </h2>
          </div>

          <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
            {!selectedExam ? (
              <p className="flex items-center gap-1.5 p-4 text-xs text-slate-400">
                <Lock className="h-3.5 w-3.5" /> Select or create an Exam under a Category first.
              </p>
            ) : subjectsInExam.length === 0 ? (
              <p className="p-4 text-xs text-slate-400">
                No subjects under {selectedExam.name} yet. Add one below.
              </p>
            ) : (
              subjectsInExam.map((subj) => (
                <div
                  key={subj.id}
                  className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs hover:bg-[#F8FAFC]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-[#0E1324]">{subj.name}</p>
                    <p className="font-mono text-[10px] text-slate-500">
                      /{subj.slug} • {subj.question_count} Qs • {subj.max_marks} M • #{subj.sort_order}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEditSubject(subj)}
                      className="rounded border border-[#E2E8F0] bg-white p-1 text-slate-600 hover:border-[#FF6B00]"
                      title="Edit subject"
                    >
                      <Edit3 className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === subj.id}
                      onClick={() => handleDeleteSubject(subj)}
                      className="rounded border border-rose-200 bg-rose-50 p-1 text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      title="Delete subject"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSaveSubject} className="mt-auto space-y-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase text-slate-600">
                {editingSubjId ? 'Edit Subject' : `Add Subject in ${selectedExam?.name || '—'}`}
              </p>
              {editingSubjId && (
                <button type="button" onClick={() => resetSubjectForm()} className="inline-flex items-center gap-0.5 text-[11px] text-slate-500 hover:text-[#0E1324]">
                  <X className="h-3 w-3" /> Cancel
                </button>
              )}
            </div>
            <input
              type="text"
              required
              disabled={!selectedExam}
              value={subjName}
              onChange={(e) => {
                const v = e.target.value;
                setSubjName(v);
                if (!subjSlugTouched) setSubjSlug(slugify(v));
              }}
              placeholder="Subject Name (e.g. Quantitative Aptitude)"
              className="w-full rounded border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs disabled:opacity-60"
            />
            <input
              type="text"
              required
              disabled={!selectedExam}
              value={subjSlug}
              onChange={(e) => {
                setSubjSlugTouched(true);
                setSubjSlug(slugify(e.target.value));
              }}
              placeholder="subject-slug"
              className="w-full rounded border border-[#E2E8F0] bg-white px-3 py-1.5 font-mono text-[11px] disabled:opacity-60"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min={0}
                disabled={!selectedExam}
                value={subjQuestions}
                onChange={(e) => setSubjQuestions(e.target.value)}
                title="Questions"
                placeholder="Qs"
                className="rounded border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs disabled:opacity-60"
              />
              <input
                type="number"
                min={0}
                disabled={!selectedExam}
                value={subjMarks}
                onChange={(e) => setSubjMarks(e.target.value)}
                title="Max Marks"
                placeholder="Marks"
                className="rounded border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs disabled:opacity-60"
              />
              <input
                type="number"
                min={1}
                disabled={!selectedExam}
                value={subjOrder}
                onChange={(e) => setSubjOrder(e.target.value)}
                title="Sort Order"
                placeholder="Order"
                className="rounded border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs disabled:opacity-60"
              />
            </div>
            <button
              type="submit"
              disabled={!selectedExam || busyId === 'subj'}
              className="w-full rounded bg-[#0E1324] px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {editingSubjId ? 'Update Subject' : 'Create Subject'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
