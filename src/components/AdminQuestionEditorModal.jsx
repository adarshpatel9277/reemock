'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ImagePlus,
  Layers,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import AdminField from '@/components/AdminField';
import { createClient } from '@/lib/supabase/client';
import { formatMathPreview } from '@/lib/mathRender';
import { canPublishQuestions, canReviewQuestions } from '@/lib/rbac';

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'pending_review', label: 'Pending Review' },
  { value: 'approved', label: 'Approved' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
];

export default function AdminQuestionEditorModal({
  initialQuestion = null,
  exams = [],
  userRole = 'admin',
  onClose,
  onSaved,
}) {
  const isEditing = Boolean(initialQuestion?.id);
  const canPublish = canPublishQuestions(userRole);
  const canReview = canReviewQuestions(userRole);

  const [examIds, setExamIds] = useState(
    Array.isArray(initialQuestion?.mapped_exam_ids)
      ? initialQuestion.mapped_exam_ids
      : []
  );
  const [subject, setSubject] = useState(
    initialQuestion?.subject || initialQuestion?.section_name || 'Quantitative Aptitude'
  );
  const [topic, setTopic] = useState(
    initialQuestion?.topic || initialQuestion?.chapter_name || ''
  );
  const [subtopic, setSubtopic] = useState(
    initialQuestion?.subtopic || initialQuestion?.topic_name || ''
  );
  const [difficulty, setDifficulty] = useState(
    initialQuestion?.difficulty || 'moderate'
  );
  const [status, setStatus] = useState(
    initialQuestion?.status || (canPublish ? 'published' : 'pending_review')
  );
  const [reviewerComment, setReviewerComment] = useState(
    initialQuestion?.reviewer_comment || ''
  );
  const [tagsText, setTagsText] = useState(
    Array.isArray(initialQuestion?.tags) ? initialQuestion.tags.join(', ') : ''
  );

  const [passageEn, setPassageEn] = useState(initialQuestion?.passage_en || '');
  const [passageHi, setPassageHi] = useState(initialQuestion?.passage_hi || '');
  const [qEn, setQEn] = useState(initialQuestion?.question_en || '');
  const [qHi, setQHi] = useState(initialQuestion?.question_hi || '');
  const [optsEn, setOptsEn] = useState(
    Array.isArray(initialQuestion?.options_en) &&
      initialQuestion.options_en.length === 4
      ? initialQuestion.options_en
      : ['', '', '', '']
  );
  const [optsHi, setOptsHi] = useState(
    Array.isArray(initialQuestion?.options_hi) &&
      initialQuestion.options_hi.length === 4
      ? initialQuestion.options_hi
      : ['', '', '', '']
  );
  const [correctOpt, setCorrectOpt] = useState(
    Number(initialQuestion?.correct_option ?? 0)
  );
  const [expEn, setExpEn] = useState(initialQuestion?.explanation_en || '');
  const [expHi, setExpHi] = useState(initialQuestion?.explanation_hi || '');
  const [imageUrl, setImageUrl] = useState(initialQuestion?.image_url || '');
  const [videoUrl, setVideoUrl] = useState(
    initialQuestion?.video_solution_url || ''
  );

  // #18 Pro Solution Fields
  const [shortcutEn, setShortcutEn] = useState(
    initialQuestion?.shortcut_en || ''
  );
  const [shortcutHi, setShortcutHi] = useState(
    initialQuestion?.shortcut_hi || ''
  );
  const [formula, setFormula] = useState(initialQuestion?.formula || '');
  const [commonMistakeEn, setCommonMistakeEn] = useState(
    initialQuestion?.common_mistake_en || ''
  );
  const [commonMistakeHi, setCommonMistakeHi] = useState(
    initialQuestion?.common_mistake_hi || ''
  );
  const [estimatedSeconds, setEstimatedSeconds] = useState(
    initialQuestion?.estimated_seconds
      ? String(initialQuestion.estimated_seconds)
      : ''
  );

  // #19 PYQ Metadata
  const [isPyq, setIsPyq] = useState(Boolean(initialQuestion?.is_pyq));
  const [pyqYear, setPyqYear] = useState(
    initialQuestion?.pyq_year ? String(initialQuestion.pyq_year) : ''
  );
  const [pyqStage, setPyqStage] = useState(initialQuestion?.pyq_stage || '');
  const [pyqShift, setPyqShift] = useState(initialQuestion?.pyq_shift || '');
  const [pyqAuthenticity, setPyqAuthenticity] = useState(
    initialQuestion?.pyq_authenticity || 'verified_official'
  );

  const [showMathPreview, setShowMathPreview] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [duplicates, setDuplicates] = useState([]);
  const [checkingDup, setCheckingDup] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  function toggleExam(examId) {
    setExamIds((prev) =>
      prev.includes(examId)
        ? prev.filter((id) => id !== examId)
        : [...prev, examId]
    );
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingImage(true);
    setErrorMsg('');
    try {
      const supabase = createClient();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `questions/${Date.now()}-${safeName}`;
      const { error } = await supabase.storage
        .from('site-assets')
        .upload(path, file, { upsert: true });
      if (error) {
        setErrorMsg(`Image upload failed: ${error.message}`);
        return;
      }
      const { data } = supabase.storage.from('site-assets').getPublicUrl(path);
      if (data?.publicUrl) {
        setImageUrl(data.publicUrl);
      }
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleDuplicateCheck() {
    if (qEn.trim().length < 10) return;
    setCheckingDup(true);
    try {
      const res = await fetch(
        `/api/admin/questions?mode=check_duplicate&q=${encodeURIComponent(
          qEn.trim()
        )}${isEditing ? `&excludeId=${encodeURIComponent(initialQuestion.id)}` : ''}`
      );
      if (res.ok) {
        const data = await res.json();
        setDuplicates(data.duplicates ?? []);
      }
    } finally {
      setCheckingDup(false);
    }
  }

  async function handleCloneAsDraft() {
    if (!isEditing) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/questions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: initialQuestion.id, action: 'clone' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'Could not clone question.');
        return;
      }
      onSaved(data.question, 'Cloned question as Draft.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');

    try {
      const payload = {
        ...(isEditing ? { id: initialQuestion.id } : {}),
        test_id: initialQuestion?.test_id || null,
        exam_ids: examIds,
        subject,
        topic,
        subtopic,
        difficulty,
        status,
        reviewer_comment: reviewerComment,
        tags: tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        passage_en: passageEn,
        passage_hi: passageHi,
        question_en: qEn,
        question_hi: qHi,
        options_en: optsEn,
        options_hi: optsHi,
        correct_option: correctOpt,
        explanation_en: expEn,
        explanation_hi: expHi,
        image_url: imageUrl,
        video_solution_url: videoUrl,
        shortcut_en: shortcutEn,
        shortcut_hi: shortcutHi,
        formula,
        common_mistake_en: commonMistakeEn,
        common_mistake_hi: commonMistakeHi,
        estimated_seconds: estimatedSeconds,
        is_pyq: isPyq,
        pyq_year: pyqYear,
        pyq_stage: pyqStage,
        pyq_shift: pyqShift,
        pyq_authenticity: pyqAuthenticity,
      };

      const res = await fetch('/api/admin/questions', {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.question) {
        setErrorMsg(data?.error || 'Could not save question.');
        return;
      }
      onSaved(
        data.question,
        isEditing ? 'Question updated cleanly.' : 'Question created and mapped.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/45 p-4 backdrop-blur-xs">
      <div className="my-6 w-full max-w-4xl rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#0E1324]">
              {isEditing ? 'Edit Bank Question' : 'Create Bank Question'}
            </h2>
            <p className="text-xs text-slate-500">
              Single source record shared across any number of exams via Multi-Exam Mapping (#17).
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isEditing && (
              <button
                type="button"
                disabled={saving}
                onClick={handleCloneAsDraft}
                className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
              >
                <Copy className="h-3.5 w-3.5" /> Clone as Draft
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E2E8F0] p-2 text-slate-500 hover:text-[#0E1324]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-6">
          {/* #17 Multi-Exam Mapping Pills */}
          <div className="rounded-2xl border border-orange-200 bg-[#FFF7ED]/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#FF6B00]">
                <Layers className="h-4 w-4" />
                Map to Exams (#17 Multi-Exam Sharing)
              </span>
              <span className="text-[11px] font-semibold text-slate-600">
                {examIds.length} exam(s) selected
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Tag one or multiple exams so this single question appears in practice drills and mock builders without duplication.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {exams.map((ex) => {
                const active = examIds.includes(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => toggleExam(ex.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                        : 'border-[#E2E8F0] bg-white text-[#0E1324] hover:border-[#FF6B00]'
                    }`}
                  >
                    {active && <Check className="h-3 w-3" />}
                    <span>{ex.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Taxonomy & Workflow Status */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AdminField label="Subject" required>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Quantitative Aptitude"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
              />
            </AdminField>
            <AdminField label="Chapter / Topic">
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Percentage"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
              />
            </AdminField>
            <AdminField label="Subtopic (Optional)">
              <input
                type="text"
                value={subtopic}
                onChange={(e) => setSubtopic(e.target.value)}
                placeholder="e.g. Successive Change"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
              />
            </AdminField>
            <AdminField label="Difficulty">
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
              >
                <option value="easy">Easy</option>
                <option value="moderate">Moderate</option>
                <option value="hard">Hard</option>
              </select>
            </AdminField>
            <AdminField label="Workflow Status">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    disabled={
                      (opt.value === 'published' && !canPublish) ||
                      (opt.value === 'approved' && !canReview)
                    }
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </AdminField>
            <AdminField label="Correct Option" required>
              <select
                value={correctOpt}
                onChange={(e) => setCorrectOpt(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
              >
                <option value={0}>Option A</option>
                <option value={1}>Option B</option>
                <option value={2}>Option C</option>
                <option value={3}>Option D</option>
              </select>
            </AdminField>
            <AdminField label="Tags (Comma Separated)" className="sm:col-span-2">
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="tcs-pattern, arithmetic, high-yield"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
              />
            </AdminField>
          </div>

          {canReview && (
            <AdminField
              label="Reviewer Comment (Optional)"
              helper="Visible to editors & admins during question quality audits."
            >
              <input
                type="text"
                value={reviewerComment}
                onChange={(e) => setReviewerComment(e.target.value)}
                placeholder="Note on verification, answer key check, or translation fix"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
              />
            </AdminField>
          )}

          {/* Optional Passage */}
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Comprehension Passage (English - Optional)">
              <textarea
                rows={2}
                value={passageEn}
                onChange={(e) => setPassageEn(e.target.value)}
                placeholder="Optional shared reading or DI passage in English..."
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324]"
              />
            </AdminField>
            <AdminField label="Comprehension Passage (Hindi - Optional)">
              <textarea
                rows={2}
                value={passageHi}
                onChange={(e) => setPassageHi(e.target.value)}
                placeholder="Optional Hindi passage text..."
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324]"
              />
            </AdminField>
          </div>

          {/* Question Statements + Math Preview + Duplicate Check */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[#0E1324]">
                Question Statement &amp; Math Equations
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowMathPreview((p) => !p)}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
                >
                  {showMathPreview ? 'Hide Math Preview' : 'Preview Math Symbols'}
                </button>
                <button
                  type="button"
                  disabled={checkingDup || qEn.trim().length < 10}
                  onClick={handleDuplicateCheck}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00] disabled:opacity-40"
                >
                  {checkingDup ? 'Checking...' : 'Check Duplicates'}
                </button>
              </div>
            </div>

            {duplicates.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <p className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Possible existing similar question(s) in bank:
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {duplicates.map((d) => (
                    <li key={d.id} className="truncate">
                      [{d.section_name}] {d.question_en}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <AdminField label="Question Text (English)" required>
                <textarea
                  required
                  rows={3}
                  value={qEn}
                  onChange={(e) => setQEn(e.target.value)}
                  placeholder="Enter question statement (supports $...$ math expressions)..."
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324]"
                />
              </AdminField>
              <AdminField label="Question Text (Hindi - Optional)">
                <textarea
                  rows={3}
                  value={qHi}
                  onChange={(e) => setQHi(e.target.value)}
                  placeholder="Optional Hindi translation..."
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324]"
                />
              </AdminField>
            </div>

            {showMathPreview && qEn && (
              <div className="rounded-xl border border-blue-200 bg-[#F3F8FF] p-3 text-xs text-[#0E1324]">
                <span className="font-bold text-blue-700">Math Preview: </span>
                {formatMathPreview(qEn)}
              </div>
            )}
          </div>

          {/* 4 Bilingual Options */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase text-[#0E1324]">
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
                  placeholder={`Option ${String.fromCharCode(65 + i)}`}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
                />
              ))}
            </div>
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase text-[#0E1324]">
                Options (Hindi - Optional)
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
                  placeholder={`Option ${String.fromCharCode(65 + i)} (Hindi)`}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
                />
              ))}
            </div>
          </div>

          {/* Diagram Image Upload & Explanations */}
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Diagram Image (Upload or URL)">
              <div className="flex gap-2">
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="min-w-0 flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
                />
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]">
                  <ImagePlus className="h-4 w-4 text-[#FF6B00]" />
                  <span>{uploadingImage ? 'Uploading...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingImage}
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </AdminField>

            <AdminField label="Video Solution URL (Optional)">
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
              />
            </AdminField>

            <AdminField label="Detailed Explanation (English)">
              <textarea
                rows={2}
                value={expEn}
                onChange={(e) => setExpEn(e.target.value)}
                placeholder="Step-by-step detailed solution..."
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324]"
              />
            </AdminField>
            <AdminField label="Detailed Explanation (Hindi - Optional)">
              <textarea
                rows={2}
                value={expHi}
                onChange={(e) => setExpHi(e.target.value)}
                placeholder="Optional Hindi explanation..."
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324]"
              />
            </AdminField>
          </div>

          {/* #18 Pro Solution Fields */}
          <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#0E1324]">
              <Sparkles className="h-4 w-4 text-[#FF6B00]" />
              <span>Pro Solution Enhancements (#18)</span>
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminField label="Shortcut / Exam Trick (English)">
                <input
                  type="text"
                  value={shortcutEn}
                  onChange={(e) => setShortcutEn(e.target.value)}
                  placeholder="Fast mental shortcut or option elimination trick"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0E1324]"
                />
              </AdminField>
              <AdminField label="Shortcut / Exam Trick (Hindi - Optional)">
                <input
                  type="text"
                  value={shortcutHi}
                  onChange={(e) => setShortcutHi(e.target.value)}
                  placeholder="Optional Hindi shortcut trick"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0E1324]"
                />
              </AdminField>
              <AdminField label="Key Formula (Optional)">
                <input
                  type="text"
                  value={formula}
                  onChange={(e) => setFormula(e.target.value)}
                  placeholder="e.g. Net % = a + b + (ab)/100"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 font-mono text-xs text-[#0E1324]"
                />
              </AdminField>
              <AdminField label="Estimated Solving Time">
                <div className="flex items-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                  <input
                    type="number"
                    min={5}
                    value={estimatedSeconds}
                    onChange={(e) => setEstimatedSeconds(e.target.value)}
                    placeholder="45"
                    className="w-full px-3 py-2 text-sm font-bold text-[#0E1324] focus:outline-none"
                  />
                  <span className="border-l border-[#E2E8F0] bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600">
                    Sec
                  </span>
                </div>
              </AdminField>
              <AdminField label="Common Mistake Alert (English)">
                <input
                  type="text"
                  value={commonMistakeEn}
                  onChange={(e) => setCommonMistakeEn(e.target.value)}
                  placeholder="Typical trap students make here"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0E1324]"
                />
              </AdminField>
              <AdminField label="Common Mistake Alert (Hindi - Optional)">
                <input
                  type="text"
                  value={commonMistakeHi}
                  onChange={(e) => setCommonMistakeHi(e.target.value)}
                  placeholder="Optional Hindi trap alert"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0E1324]"
                />
              </AdminField>
            </div>
          </div>

          {/* #19 PYQ Authenticity Metadata */}
          <div className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#0E1324]">
              <input
                type="checkbox"
                checked={isPyq}
                onChange={(e) => setIsPyq(e.target.checked)}
                className="h-4 w-4 accent-[#FF6B00]"
              />
              <span>Tag as Previous Year Question (PYQ #19)</span>
            </label>
            {isPyq && (
              <div className="grid gap-3 sm:grid-cols-4">
                <AdminField label="PYQ Year">
                  <input
                    type="number"
                    value={pyqYear}
                    onChange={(e) => setPyqYear(e.target.value)}
                    placeholder="2024"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
                  />
                </AdminField>
                <AdminField label="Stage">
                  <input
                    type="text"
                    value={pyqStage}
                    onChange={(e) => setPyqStage(e.target.value)}
                    placeholder="Tier-1 / Prelims"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
                  />
                </AdminField>
                <AdminField label="Shift">
                  <input
                    type="text"
                    value={pyqShift}
                    onChange={(e) => setPyqShift(e.target.value)}
                    placeholder="Shift 2"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
                  />
                </AdminField>
                <AdminField label="Authenticity">
                  <select
                    value={pyqAuthenticity}
                    onChange={(e) => setPyqAuthenticity(e.target.value)}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
                  >
                    <option value="verified_official">Verified Official PYQ</option>
                    <option value="pattern_practice">PYQ-Pattern Practice</option>
                  </select>
                </AdminField>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E2E8F0] px-5 py-2.5 text-xs font-bold text-[#0E1324]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#EA580C] disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>
                {saving
                  ? 'Saving...'
                  : isEditing
                    ? 'Save Question Changes'
                    : 'Save Question'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
