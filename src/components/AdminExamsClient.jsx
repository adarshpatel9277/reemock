'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Edit3,
  FolderPlus,
  FolderTree,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import AdminField from '@/components/AdminField';

export default function AdminExamsClient({ initialCategories, initialExams }) {
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories);
  const [exams, setExams] = useState(initialExams);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busyId, setBusyId] = useState('');

  // Category Form
  const [editingCatId, setEditingCatId] = useState(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catOrder, setCatOrder] = useState(1);

  // Exam Form (#9 Deeper Hierarchy + Official URL + Pattern + Syllabus)
  const [editingExamId, setEditingExamId] = useState(null);
  const [examCatId, setExamCatId] = useState(initialCategories[0]?.id ?? '');
  const [examName, setExamName] = useState('');
  const [examSlug, setExamSlug] = useState('');
  const [examDesc, setExamDesc] = useState('');
  const [officialSourceUrl, setOfficialSourceUrl] = useState('');
  const [stagesText, setStagesText] = useState('Tier-1 (Prelims), Tier-2 (Mains)');
  const [patternSummary, setPatternSummary] = useState('');
  const [syllabusInput, setSyllabusInput] = useState('[]');
  const [examActive, setExamActive] = useState(true);

  function notify(msg, isError = false) {
    if (isError) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  }

  function resetCategoryForm() {
    setEditingCatId(null);
    setCatName('');
    setCatSlug('');
    setCatOrder(categories.length + 1);
  }

  function startEditCategory(cat) {
    setEditingCatId(cat.id);
    setCatName(cat.name || '');
    setCatSlug(cat.slug || '');
    setCatOrder(cat.display_order || 1);
  }

  async function handleSaveCategory(e) {
    e.preventDefault();
    setBusyId('cat');
    try {
      const res = await fetch('/api/admin/exams', {
        method: editingCatId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'category',
          ...(editingCatId ? { id: editingCatId } : {}),
          payload: {
            name: catName,
            slug: catSlug,
            display_order: Number(catOrder) || 1,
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
        if (!examCatId) setExamCatId(data.category.id);
        notify(`Created category "${data.category.name}".`);
      }
      resetCategoryForm();
      router.refresh();
    } finally {
      setBusyId('');
    }
  }

  async function handleDeleteCategory(cat) {
    if (
      !window.confirm(
        `Delete category "${cat.name}"? Exams under it may also be affected.`
      )
    ) {
      return;
    }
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
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      if (editingCatId === cat.id) resetCategoryForm();
      notify(`Deleted category "${cat.name}".`);
      router.refresh();
    } finally {
      setBusyId('');
    }
  }

  function resetExamForm() {
    setEditingExamId(null);
    setExamName('');
    setExamSlug('');
    setExamDesc('');
    setOfficialSourceUrl('');
    setStagesText('Tier-1 (Prelims), Tier-2 (Mains)');
    setPatternSummary('');
    setSyllabusInput('[]');
    setExamActive(true);
  }

  function startEditExam(exam) {
    setEditingExamId(exam.id);
    setExamCatId(exam.category_id || '');
    setExamName(exam.name || '');
    setExamSlug(exam.slug || '');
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
        : '[\n  {\n    "stage": "Tier-1",\n    "subject": "Quantitative Aptitude",\n    "topics": ["Percentage", "Ratio", "Profit & Loss"]\n  }\n]'
    );
    setExamActive(exam.is_active !== false);
  }

  async function handleSaveExam(e) {
    e.preventDefault();
    setBusyId('exam');
    try {
      let parsedSyllabus = [];
      try {
        const tmp = JSON.parse(syllabusInput || '[]');
        if (Array.isArray(tmp)) parsedSyllabus = tmp;
      } catch {
        parsedSyllabus = [];
      }

      let parsedPattern = {};
      if (patternSummary.trim().startsWith('{')) {
        try {
          parsedPattern = JSON.parse(patternSummary);
        } catch {
          parsedPattern = { summary: patternSummary.trim() };
        }
      } else if (patternSummary.trim()) {
        parsedPattern = { summary: patternSummary.trim() };
      }

      const stagesJson = stagesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch('/api/admin/exams', {
        method: editingExamId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'exam',
          ...(editingExamId ? { id: editingExamId } : {}),
          payload: {
            category_id: examCatId,
            name: examName,
            slug: examSlug,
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
        setExams((prev) =>
          prev.map((x) => (x.id === editingExamId ? data.exam : x))
        );
        notify(`Updated exam "${data.exam.name}".`);
      } else {
        setExams((prev) => [...prev, data.exam]);
        notify(`Created exam "${data.exam.name}".`);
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
      setExams((prev) => prev.filter((x) => x.id !== exam.id));
      if (editingExamId === exam.id) resetExamForm();
      notify(`Deleted exam "${exam.name}".`);
      router.refresh();
    } finally {
      setBusyId('');
    }
  }

  const categoryNameById = Object.fromEntries(
    categories.map((c) => [c.id, c.name])
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0E1324]">
          Exams &amp; Categories Manager
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Create, edit, reorder, and remove Exam Categories and individual Exams.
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

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Category Form */}
        <form
          onSubmit={handleSaveCategory}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0E1324]">
              <FolderPlus className="h-4 w-4 text-[#FF6B00]" />
              <span>
                {editingCatId ? 'Edit Category' : 'Add Exam Category'}
              </span>
            </h2>
            {editingCatId && (
              <button
                type="button"
                onClick={resetCategoryForm}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0E1324]"
              >
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
            )}
          </div>
          <AdminField
            label="Category Name"
            required
            helper="Parent group displayed in exam filters (e.g. SSC, Banking)."
          >
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category Name (e.g. SSC / Banking / Railways)"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>
          <div className="grid grid-cols-2 gap-3">
            <AdminField
              label="URL Slug"
              helper="Auto-generated cleanly if left blank."
            >
              <input
                type="text"
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                placeholder="e.g. ssc"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-xs text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </AdminField>
            <AdminField
              label="Display Order"
              helper="Lower numbers appear first."
            >
              <div className="flex items-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#FF6B00] focus-within:bg-white">
                <input
                  type="number"
                  min={1}
                  value={catOrder}
                  onChange={(e) => setCatOrder(e.target.value)}
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm font-bold text-[#0E1324] focus:outline-none"
                />
                <span className="border-l border-[#E2E8F0] bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-600">
                  Pos
                </span>
              </div>
            </AdminField>
          </div>
          <button
            type="submit"
            disabled={busyId === 'cat'}
            className="rounded-xl bg-[#0E1324] px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {editingCatId ? 'Update Category' : 'Create Category'}
          </button>
        </form>

        {/* Exam Form */}
        <form
          onSubmit={handleSaveExam}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0E1324]">
              <Plus className="h-4 w-4 text-[#FF6B00]" />
              <span>{editingExamId ? 'Edit Exam' : 'Add Exam'}</span>
            </h2>
            {editingExamId && (
              <button
                type="button"
                onClick={resetExamForm}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0E1324]"
              >
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
            )}
          </div>
          <AdminField
            label="Parent Category"
            required
            helper="Choose the exam family this examination belongs to."
          >
            <select
              required
              value={examCatId}
              onChange={(e) => setExamCatId(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            >
              <option value="">Select Category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </AdminField>
          <div className="grid grid-cols-2 gap-3">
            <AdminField label="Exam Name" required>
              <input
                type="text"
                required
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                placeholder="e.g. SSC CGL"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </AdminField>
            <AdminField label="URL Slug">
              <input
                type="text"
                value={examSlug}
                onChange={(e) => setExamSlug(e.target.value)}
                placeholder="e.g. ssc-cgl"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-xs text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </AdminField>
          </div>
          <AdminField label="Short Description (Optional)">
            <input
              type="text"
              value={examDesc}
              onChange={(e) => setExamDesc(e.target.value)}
              placeholder="One-line exam overview for students"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminField
              label="Official Source URL (Optional)"
              helper="Displayed on the public SEO Exam page."
            >
              <input
                type="url"
                value={officialSourceUrl}
                onChange={(e) => setOfficialSourceUrl(e.target.value)}
                placeholder="https://ssc.gov.in"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </AdminField>
            <AdminField
              label="Exam Stages (Comma Separated)"
              helper="e.g. Tier-1, Tier-2, Skill Test"
            >
              <input
                type="text"
                value={stagesText}
                onChange={(e) => setStagesText(e.target.value)}
                placeholder="Tier-1, Tier-2"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </AdminField>
          </div>
          <AdminField
            label="Exam Pattern Summary (or JSON)"
            helper="Appears cleanly inside the Exam Pattern card on /exams/[slug]."
          >
            <input
              type="text"
              value={patternSummary}
              onChange={(e) => setPatternSummary(e.target.value)}
              placeholder="100 Questions • 200 Marks • 60 Minutes • +2 / -0.5 Marking"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>
          <AdminField
            label="Structured Syllabus JSON (Stage -> Subject -> Topics -> Subtopics)"
            helper='Example: [{"stage":"Tier-1","subject":"Maths","topics":["Percentage","Ratio"]}]'
          >
            <textarea
              rows={3}
              value={syllabusInput}
              onChange={(e) => setSyllabusInput(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 font-mono text-xs text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={examActive}
              onChange={(e) => setExamActive(e.target.checked)}
              className="h-4 w-4 accent-[#FF6B00]"
            />
            Active on Homepage &amp; Exam Picker
          </label>
          <button
            type="submit"
            disabled={busyId === 'exam'}
            className="rounded-xl bg-[#FF6B00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#EA580C] disabled:opacity-50"
          >
            {editingExamId ? 'Update Exam' : 'Create Exam'}
          </button>
        </form>
      </div>

      {/* Existing Categories */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#0E1324]">
            <FolderTree className="h-4 w-4 text-[#FF6B00]" />
            <span>Exam Categories ({categories.length})</span>
          </h2>
        </div>
        <div className="divide-y divide-slate-100">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
            >
              <div>
                <p className="font-semibold text-[#0E1324]">{cat.name}</p>
                <p className="text-xs text-slate-500">
                  Slug: {cat.slug} • Order: {cat.display_order}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEditCategory(cat)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  disabled={busyId === cat.id}
                  onClick={() => handleDeleteCategory(cat)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Existing Exams */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-bold text-[#0E1324]">
            Exams ({exams.length})
          </h2>
        </div>
        <div className="divide-y divide-slate-100">
          {exams.map((exam) => (
            <div
              key={exam.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-[#0E1324]">{exam.name}</p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      exam.is_active
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {exam.is_active ? 'Active' : 'Hidden'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {categoryNameById[exam.category_id] || 'Uncategorized'} • /exams/
                  {exam.slug}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEditExam(exam)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  disabled={busyId === exam.id}
                  onClick={() => handleDeleteExam(exam)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
