'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileUp,
  Trash2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function AdminPyqClient({
  exams,
  batches,
  initialMaterials,
}) {
  const [materials, setMaterials] = useState(initialMaterials);
  const [examId, setExamId] = useState(exams[0]?.id ?? '');
  const [batchId, setBatchId] = useState('');
  const [title, setTitle] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [shift, setShift] = useState('');
  const [subject, setSubject] = useState('');
  const [chapterName, setChapterName] = useState('');
  const [materialType, setMaterialType] = useState('pyq');
  const [isFree, setIsFree] = useState(true);
  const [pdfFile, setPdfFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleUpload(e) {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');

    if (!pdfFile) {
      setErrorMsg('Please choose a PDF file to upload.');
      return;
    }

    setUploading(true);
    try {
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

      const { data: inserted, error: insertError } = await supabase
        .from('pyq_materials')
        .insert({
          exam_id: examId,
          batch_id: batchId || null,
          title: title.trim(),
          year: Number(year) || null,
          shift: shift.trim() || null,
          subject: subject.trim() || null,
          chapter_name: chapterName.trim() || null,
          material_type: materialType,
          pdf_url: publicUrl,
          is_free: isFree,
        })
        .select('*, exams(name)')
        .single();

      if (insertError) {
        setErrorMsg(insertError.message);
        return;
      }

      setMaterials((prev) => [inserted, ...prev]);
      setTitle('');
      setShift('');
      setSubject('');
      setChapterName('');
      setPdfFile(null);
      setStatusMsg(`Uploaded "${inserted.title}" to pyq-pdfs bucket.`);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id) {
    const supabase = createClient();
    const { error } = await supabase.from('pyq_materials').delete().eq('id', id);
    if (!error) {
      setMaterials((prev) => prev.filter((m) => m.id !== id));
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">
          PYQ PDF Uploader (`pyq-pdfs`)
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Upload Previous Year Question PDFs to Supabase Storage and save
          searchable metadata.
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

      <form
        onSubmit={handleUpload}
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-6"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <select
            required
            value={examId}
            onChange={(e) => setExamId(e.target.value)}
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
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="">No specific batch (Free / Pass)</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (e.g. SSC CGL 2024 Tier-1 Paper)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder="Year"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <input
            type="text"
            value={shift}
            onChange={(e) => setShift(e.target.value)}
            placeholder="Shift (e.g. Shift 1)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject (e.g. Combined / Maths)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <select
            value={materialType}
            onChange={(e) => setMaterialType(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="pyq">PYQ PDF</option>
            <option value="formula_sheet">Formula Sheet</option>
            <option value="revision_note">Revision Note</option>
          </select>

          <input
            type="text"
            value={chapterName}
            onChange={(e) => setChapterName(e.target.value)}
            placeholder="Chapter Name (optional)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <input
            type="file"
            accept="application/pdf,.pdf"
            required
            onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
            className="text-sm text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-700"
          />

          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={isFree}
              onChange={(e) => setIsFree(e.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
            Free PDF
          </label>
        </div>

        <button
          type="submit"
          disabled={uploading}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          <FileUp className="h-4 w-4" />
          <span>{uploading ? 'Uploading PDF...' : 'Upload & Save PYQ'}</span>
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
        <div className="border-b border-slate-800 px-5 py-3">
          <h2 className="text-sm font-bold text-white">
            Uploaded PYQ Materials ({materials.length})
          </h2>
        </div>
        <div className="divide-y divide-slate-800">
          {materials.map((m) => (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-white">{m.title}</p>
                  <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-indigo-300">
                    {(m.material_type || 'pyq').replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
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
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:border-indigo-500"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> View
                </a>
                <button
                  type="button"
                  onClick={() => handleDelete(m.id)}
                  className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:border-rose-500/50 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
