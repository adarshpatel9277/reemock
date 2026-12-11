'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileUp,
  Trash2,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import AdminField from '@/components/AdminField';

export default function AdminPyqClient({
  exams,
  batches,
  initialMaterials,
}) {
  const [materials, setMaterials] = useState(initialMaterials);
  const [editingId, setEditingId] = useState(null);
  const [examId, setExamId] = useState(exams[0]?.id ?? '');
  const [batchId, setBatchId] = useState('');
  const [title, setTitle] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [stage, setStage] = useState('');
  const [shift, setShift] = useState('');
  const [authenticity, setAuthenticity] = useState('verified_official');
  const [subject, setSubject] = useState('');
  const [chapterName, setChapterName] = useState('');
  const [materialType, setMaterialType] = useState('pyq');
  const [isFree, setIsFree] = useState(true);
  const [pdfFile, setPdfFile] = useState(null);
  const [existingPdfUrl, setExistingPdfUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  function resetForm() {
    setEditingId(null);
    setExamId(exams[0]?.id ?? '');
    setBatchId('');
    setTitle('');
    setYear(new Date().getFullYear());
    setStage('');
    setShift('');
    setAuthenticity('verified_official');
    setSubject('');
    setChapterName('');
    setMaterialType('pyq');
    setIsFree(true);
    setPdfFile(null);
    setExistingPdfUrl('');
  }

  function startEdit(m) {
    setEditingId(m.id);
    setExamId(m.exam_id || '');
    setBatchId(m.batch_id || '');
    setTitle(m.title || '');
    setYear(m.year || new Date().getFullYear());
    setStage(m.stage || '');
    setShift(m.shift || '');
    setAuthenticity(m.authenticity || 'verified_official');
    setSubject(m.subject || '');
    setChapterName(m.chapter_name || '');
    setMaterialType(m.material_type || 'pyq');
    setIsFree(Boolean(m.is_free));
    setPdfFile(null);
    setExistingPdfUrl(m.pdf_url || '');
    setStatusMsg('');
    setErrorMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSave(e) {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');

    if (!editingId && !pdfFile) {
      setErrorMsg('Please choose a PDF file to upload.');
      return;
    }

    setUploading(true);
    try {
      let pdfUrl = existingPdfUrl;

      if (pdfFile) {
        const supabase = createClient();
        const safeName = pdfFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const filePath = `${examId || 'general'}/${Date.now()}_${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from('pyq-pdfs')
          .upload(filePath, pdfFile, {
            contentType: 'application/pdf',
            upsert: false,
          });

        if (uploadError) {
          setErrorMsg(`Storage upload failed: ${uploadError.message}`);
          return;
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from('pyq-pdfs').getPublicUrl(filePath);
        pdfUrl = publicUrl;
      }

      const payload = {
        exam_id: examId || null,
        batch_id: batchId || null,
        title: title.trim(),
        year: Number(year) || null,
        stage: stage.trim() || null,
        shift: shift.trim() || null,
        authenticity: authenticity || 'verified_official',
        subject: subject.trim() || null,
        chapter_name: chapterName.trim() || null,
        material_type: materialType,
        pdf_url: pdfUrl,
        is_free: isFree,
      };

      const res = await fetch('/api/admin/pyqs', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          payload,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.material) {
        setErrorMsg(data?.error || 'Failed to save material.');
        return;
      }

      if (editingId) {
        setMaterials((prev) =>
          prev.map((m) => (m.id === editingId ? data.material : m))
        );
        setStatusMsg(`Updated "${data.material.title}".`);
      } else {
        setMaterials((prev) => [data.material, ...prev]);
        setStatusMsg(`Uploaded "${data.material.title}" to pyq-pdfs bucket.`);
      }
      resetForm();
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(m) {
    if (!window.confirm(`Delete "${m.title}"?`)) return;
    const res = await fetch(
      `/api/admin/pyqs?id=${encodeURIComponent(m.id)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      setMaterials((prev) => prev.filter((item) => item.id !== m.id));
      if (editingId === m.id) resetForm();
      setStatusMsg(`Deleted "${m.title}".`);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0E1324]">
          PYQs, Formula Sheets &amp; Revision Notes
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload PDFs directly to Supabase Storage (`pyq-pdfs`), or edit and
          remove existing study materials.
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

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0E1324]">
            {editingId ? 'Edit Study Material' : 'Upload New Study PDF'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0E1324]"
            >
              <X className="h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AdminField
            label="Target Exam"
            required
            helper="Exam under which this PDF appears."
          >
            <select
              required
              value={examId}
              onChange={(e) => setExamId(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            >
              <option value="">Select Exam</option>
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          </AdminField>

          <AdminField
            label="Linked Batch (Optional)"
            helper="Restricts PDF to enrolled batch or All-Access holders when Paid."
          >
            <select
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            >
              <option value="">No specific batch (Free / All-Access Pass)</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </AdminField>

          <AdminField label="Material Title" required>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. SSC CGL 2024 Tier-1 Paper"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>

          <AdminField label="Exam Year" helper="Four-digit year label.">
            <div className="flex items-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#FF6B00] focus-within:bg-white">
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="2024"
                className="w-full bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#0E1324] focus:outline-none"
              />
              <span className="border-l border-[#E2E8F0] bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-600">
                Year
              </span>
            </div>
          </AdminField>

          <AdminField label="Exam Stage (Optional)" helper="e.g. Tier-1, Tier-2, Prelims, Mains.">
            <input
              type="text"
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              placeholder="e.g. Tier-1 / Prelims"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>

          <AdminField label="Shift (Optional)">
            <input
              type="text"
              value={shift}
              onChange={(e) => setShift(e.target.value)}
              placeholder="e.g. Shift 1"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>

          <AdminField
            label="Authenticity Tag"
            helper="Verify whether this is an official memory/official paper or pattern set."
          >
            <select
              value={authenticity}
              onChange={(e) => setAuthenticity(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            >
              <option value="verified_official">Verified Official PYQ</option>
              <option value="pyq_pattern">PYQ-Pattern Practice</option>
            </select>
          </AdminField>

          <AdminField label="Subject (Optional)">
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Mathematics / Combined"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>

          <AdminField label="Material Category" required>
            <select
              value={materialType}
              onChange={(e) => setMaterialType(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            >
              <option value="pyq">Previous Year Paper (PYQ PDF)</option>
              <option value="formula_sheet">Formula Sheet</option>
              <option value="revision_note">Short Revision Note</option>
            </select>
          </AdminField>

          <AdminField label="Chapter Name (Optional)">
            <input
              type="text"
              value={chapterName}
              onChange={(e) => setChapterName(e.target.value)}
              placeholder="e.g. Trigonometry"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <input
            type="file"
            accept="application/pdf,.pdf"
            required={!editingId}
            onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
            className="text-sm text-slate-600 file:mr-3 file:rounded-lg file:border file:border-slate-200 file:bg-[#F8FAFC] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#0E1324] hover:file:bg-slate-100"
          />

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={isFree}
              onChange={(e) => setIsFree(e.target.checked)}
              className="h-4 w-4 accent-[#FF6B00]"
            />
            Free PDF
          </label>
        </div>

        <button
          type="submit"
          disabled={uploading}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#EA580C] disabled:opacity-50"
        >
          <FileUp className="h-4 w-4" />
          <span>
            {uploading
              ? 'Saving PDF...'
              : editingId
                ? 'Update Material'
                : 'Upload & Save Material'}
          </span>
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-bold text-[#0E1324]">
            Uploaded Materials ({materials.length})
          </h2>
        </div>
        <div className="divide-y divide-slate-100">
          {materials.map((m) => (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-[#0E1324]">{m.title}</p>
                  <span className="rounded bg-[#FFF3EB] px-2 py-0.5 text-[10px] font-bold uppercase text-[#FF6B00]">
                    {(m.material_type || 'pyq').replace('_', ' ')}
                  </span>
                  {m.stage && (
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-[#0E1324]">
                      {m.stage}
                    </span>
                  )}
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      (m.authenticity || 'verified_official') ===
                      'verified_official'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-blue-50 text-blue-700'
                    }`}
                  >
                    {(m.authenticity || 'verified_official') ===
                    'verified_official'
                      ? 'Verified Official PYQ'
                      : 'PYQ-Pattern Practice'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {[m.exams?.name, m.year, m.shift, m.subject, m.chapter_name]
                    .filter(Boolean)
                    .join(' • ')}{' '}
                  • {m.is_free ? 'Free' : 'Paid'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={m.pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> View
                </a>
                <button
                  type="button"
                  onClick={() => startEdit(m)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(m)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
