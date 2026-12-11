'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  FileJson,
  FileSpreadsheet,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import AdminField from '@/components/AdminField';
import {
  buildSampleCsvContent,
  normalizeJsonQuestions,
  normalizeSheetRows,
} from '@/lib/questionImport';
import { TOTAL_MOCK_SLOTS, formatSlotCode } from '@/lib/catalogData';

const SAMPLE_JSON = [
  {
    section_name: 'General',
    chapter_name: 'Core Topic',
    question_order: 1,
    question_en: 'Sample question statement in English?',
    question_hi: '',
    options_en: ['Option A', 'Option B', 'Option C', 'Option D'],
    options_hi: [],
    correct_option: 0,
    explanation_en: 'Clear step-by-step explanation.',
  },
];

export default function AdminSlotQuestionStudio({
  apiBase,
  scopeKey,
  slotContextPayload,
  defaultTitlePrefix,
  defaultSectionName,
  defaultDuration = 60,
  defaultPositiveMarks = 1,
  defaultNegativeMarks = 0,
  slotsByNumber = {},
  onSlotTestUpdated,
  onNotify,
}) {
  const [slotNumber, setSlotNumber] = useState(1);
  const [activeTest, setActiveTest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loadingSlot, setLoadingSlot] = useState(true);

  // Slot metadata (prefilled from verified pattern, auto-creates mock_tests row if null)
  const [slotTitle, setSlotTitle] = useState('');
  const [durationMin, setDurationMin] = useState(defaultDuration);
  const [posMarks, setPosMarks] = useState(defaultPositiveMarks);
  const [negMarks, setNegMarks] = useState(defaultNegativeMarks);
  const [isFree, setIsFree] = useState(true);
  const [isPublished, setIsPublished] = useState(true);
  const [savingMeta, setSavingMeta] = useState(false);

  // Bulk upload state
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkPreviewRows, setBulkPreviewRows] = useState([]);
  const [bulkFileName, setBulkFileName] = useState('');

  // Manual question form state
  const [editingQId, setEditingQId] = useState(null);
  const [qSection, setQSection] = useState(defaultSectionName || 'General');
  const [qChapter, setQChapter] = useState('');
  const [qOrder, setQOrder] = useState(1);
  const [qEn, setQEn] = useState('');
  const [qHi, setQHi] = useState('');
  const [optsEn, setOptsEn] = useState(['', '', '', '']);
  const [optsHi, setOptsHi] = useState(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState(0);
  const [expEn, setExpEn] = useState('');
  const [expHi, setExpHi] = useState('');
  const [savingQ, setSavingQ] = useState(false);

  // Load slot details & questions whenever slotNumber changes (scopeKey remounts via React key)
  useEffect(() => {
    if (!scopeKey) return undefined;
    let cancelled = false;

    async function fetchSlot() {
      try {
        const params = new URLSearchParams({
          mode: 'slot_questions',
          slotNumber: String(slotNumber),
          ...slotContextPayload,
        });
        const res = await fetch(`${apiBase}?${params.toString()}`);
        const data = await res.json();
        if (cancelled) return;

        if (!res.ok) {
          onNotify?.(data?.error || 'Could not load slot.', true);
          return;
        }

        const loadedTest = data.test || null;
        const loadedQs = data.questions || [];
        setActiveTest(loadedTest);
        setQuestions(loadedQs);
        setQOrder(loadedQs.length + 1);

        const code = formatSlotCode(slotNumber);
        setSlotTitle(loadedTest?.title || `${defaultTitlePrefix} Mock ${code}`);
        setDurationMin(loadedTest?.duration_minutes ?? defaultDuration);
        setPosMarks(loadedTest?.positive_marks ?? defaultPositiveMarks);
        setNegMarks(loadedTest?.negative_marks ?? defaultNegativeMarks);
        setIsFree(loadedTest ? Boolean(loadedTest.is_free) : true);
        setIsPublished(loadedTest ? Boolean(loadedTest.is_published) : true);
      } catch {
        if (!cancelled) onNotify?.('Network error loading slot.', true);
      } finally {
        if (!cancelled) setLoadingSlot(false);
      }
    }

    fetchSlot();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiBase, scopeKey, slotNumber]);

  function handleSelectSlot(num) {
    if (num === slotNumber) return;
    setLoadingSlot(true);
    setEditingQId(null);
    setQSection(defaultSectionName || 'General');
    setSlotNumber(num);
  }

  function getSlotMetaPayload() {
    return {
      title: slotTitle.trim() || `${defaultTitlePrefix} Mock ${formatSlotCode(slotNumber)}`,
      subject_name: defaultSectionName || null,
      duration_minutes: Math.max(1, Number(durationMin) || defaultDuration),
      positive_marks: Number(posMarks) || defaultPositiveMarks,
      negative_marks: Math.max(0, Number(negMarks ?? defaultNegativeMarks)),
      is_free: isFree,
      is_published: isPublished,
    };
  }

  async function handleSaveSlotMeta() {
    if (!activeTest?.id) return;
    setSavingMeta(true);
    try {
      const meta = getSlotMetaPayload();
      const res = await fetch(apiBase, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: apiBase.includes('university') ? 'slot_meta' : 'test',
          id: activeTest.id,
          payload: meta,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.test) {
        onNotify?.(data?.error || 'Failed to update slot settings.', true);
        return;
      }
      setActiveTest(data.test);
      onSlotTestUpdated?.(slotNumber, data.test, questions.length);
      onNotify?.(`Saved settings for Slot ${formatSlotCode(slotNumber)}.`);
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleBulkFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBulkBusy(true);
    try {
      const lower = file.name.toLowerCase();
      let normalized = [];
      if (lower.endsWith('.json')) {
        normalized = normalizeJsonQuestions(JSON.parse(await file.text()));
      } else if (lower.endsWith('.csv') || lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
        const XLSX = await import('xlsx');
        const wb = lower.endsWith('.csv')
          ? XLSX.read((await file.text()).replace(/^\uFEFF/, ''), { type: 'string' })
          : XLSX.read(await file.arrayBuffer(), { type: 'array' });
        const sheetName = wb.SheetNames?.[0];
        if (!sheetName) throw new Error('No worksheet found in file.');
        normalized = normalizeSheetRows(
          XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' })
        );
      } else {
        throw new Error('Upload a .json, .csv, or .xlsx file.');
      }
      setBulkPreviewRows(normalized);
      setBulkFileName(file.name);
      onNotify?.(`Parsed ${normalized.length} questions from "${file.name}". Click Upload to commit into Slot ${formatSlotCode(slotNumber)}.`);
    } catch (err) {
      setBulkPreviewRows([]);
      setBulkFileName('');
      onNotify?.(err.message || 'Failed to parse bulk file.', true);
    } finally {
      setBulkBusy(false);
      e.target.value = '';
    }
  }

  async function handleConfirmBulkUpload() {
    if (bulkPreviewRows.length === 0) return;
    setBulkBusy(true);
    try {
      const startOrder = questions.length;
      const rows = bulkPreviewRows.map((r, i) => ({
        ...r,
        question_order: startOrder + i + 1,
      }));
      const res = await fetch(apiBase, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'slot_question_bulk',
          ...slotContextPayload,
          slotNumber,
          slotMeta: getSlotMetaPayload(),
          rows,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify?.(data?.error || 'Bulk upload failed.', true);
        return;
      }

      const params = new URLSearchParams({
        mode: 'slot_questions',
        slotNumber: String(slotNumber),
        ...slotContextPayload,
      });
      const refreshRes = await fetch(`${apiBase}?${params.toString()}`);
      const refreshed = await refreshRes.json();
      const updatedQs = refreshed.questions ?? [];
      setActiveTest(refreshed.test || data.test);
      setQuestions(updatedQs);
      setQOrder(updatedQs.length + 1);
      onSlotTestUpdated?.(slotNumber, refreshed.test || data.test, updatedQs.length);

      setBulkPreviewRows([]);
      setBulkFileName('');
      onNotify?.(`Imported ${rows.length} questions into Slot ${formatSlotCode(slotNumber)}.`);
    } finally {
      setBulkBusy(false);
    }
  }

  function resetQuestionForm(nextOrder = questions.length + 1) {
    setEditingQId(null);
    setQSection(defaultSectionName || 'General');
    setQChapter('');
    setQOrder(nextOrder);
    setQEn('');
    setQHi('');
    setOptsEn(['', '', '', '']);
    setOptsHi(['', '', '', '']);
    setQCorrect(0);
    setExpEn('');
    setExpHi('');
  }

  function startEditQuestion(q) {
    setEditingQId(q.id);
    setQSection(q.section_name || defaultSectionName || 'General');
    setQChapter(q.chapter_name || '');
    setQOrder(q.question_order || 1);
    setQEn(q.question_en || '');
    setQHi(q.question_hi || '');
    setOptsEn(Array.isArray(q.options_en) && q.options_en.length === 4 ? q.options_en : ['', '', '', '']);
    setOptsHi(Array.isArray(q.options_hi) && q.options_hi.length === 4 ? q.options_hi : ['', '', '', '']);
    setQCorrect(Number(q.correct_option ?? 0));
    setExpEn(q.explanation_en || '');
    setExpHi(q.explanation_hi || '');
  }

  async function handleSaveQuestion(e) {
    e.preventDefault();
    setSavingQ(true);
    try {
      const payload = {
        section_name: qSection.trim() || defaultSectionName || 'General',
        chapter_name: qChapter.trim() || null,
        question_order: Number(qOrder) || 1,
        question_en: qEn.trim(),
        question_hi: qHi.trim() || null,
        options_en: optsEn.map((o) => o.trim()),
        options_hi: optsHi.some((o) => o.trim()) ? optsHi.map((o) => o.trim()) : null,
        correct_option: Number(qCorrect),
        explanation_en: expEn.trim() || null,
        explanation_hi: expHi.trim() || null,
      };

      if (editingQId) {
        const res = await fetch(apiBase, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: apiBase.includes('university') ? 'slot_question' : 'question',
            id: editingQId,
            payload,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.question) {
          onNotify?.(data?.error || 'Could not update question.', true);
          return;
        }
        setQuestions((prev) =>
          prev.map((item) => (item.id === editingQId ? data.question : item))
        );
        onNotify?.('Updated question.');
        resetQuestionForm(questions.length + 1);
      } else {
        const res = await fetch(apiBase, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'slot_question',
            ...slotContextPayload,
            slotNumber,
            slotMeta: getSlotMetaPayload(),
            payload,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.question) {
          onNotify?.(data?.error || 'Could not add question.', true);
          return;
        }
        const nextQs = [...questions, data.question];
        setActiveTest(data.test || activeTest);
        setQuestions(nextQs);
        onSlotTestUpdated?.(slotNumber, data.test || activeTest, nextQs.length);
        onNotify?.(`Added question to Slot ${formatSlotCode(slotNumber)}.`);
        resetQuestionForm(nextQs.length + 1);
      }
    } finally {
      setSavingQ(false);
    }
  }

  async function handleDeleteQuestion(q) {
    if (!window.confirm(`Delete Question #${q.question_order}?`)) return;
    const kindParam = apiBase.includes('university') ? 'slot_question' : 'question';
    const res = await fetch(
      `${apiBase}?kind=${kindParam}&id=${encodeURIComponent(q.id)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      const nextQs = questions.filter((item) => item.id !== q.id);
      setQuestions(nextQs);
      if (activeTest) onSlotTestUpdated?.(slotNumber, activeTest, nextQs.length);
      if (editingQId === q.id) resetQuestionForm(nextQs.length + 1);
      onNotify?.('Deleted question.');
    }
  }

  function downloadTemplate(type) {
    const isJson = type === 'json';
    const content = isJson
      ? JSON.stringify(SAMPLE_JSON, null, 2)
      : buildSampleCsvContent();
    const blob = new Blob([content], {
      type: isJson ? 'application/json' : 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = isJson ? 'reemock-slot-template.json' : 'reemock-slot-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* 50-Slot Picker Grid (#001 to #050) */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
          <div>
            <h3 className="text-sm font-extrabold text-[#0E1324]">
              Pick Mock Slot (#001 – #050)
            </h3>
            <p className="text-xs text-slate-500">
              Empty slots auto-create their mock test record the moment you add or bulk-import questions.
            </p>
          </div>
          <span className="rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
            Active: Slot {formatSlotCode(slotNumber)}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-10">
          {Array.from({ length: TOTAL_MOCK_SLOTS }, (_, i) => i + 1).map((num) => {
            const slotInfo = slotsByNumber[num];
            const count = Number(slotInfo?.questionCount || 0);
            const selected = num === slotNumber;
            return (
              <button
                key={num}
                type="button"
                onClick={() => handleSelectSlot(num)}
                className={`flex flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center transition ${
                  selected
                    ? 'border-[#FF6B00] bg-[#FF6B00] text-white shadow-xs'
                    : count > 0
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:border-[#FF6B00]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324] hover:border-[#FF6B00]'
                }`}
              >
                <span className="font-mono text-xs font-extrabold">
                  {formatSlotCode(num)}
                </span>
                <span
                  className={`text-[10px] font-semibold ${
                    selected
                      ? 'text-white/90'
                      : count > 0
                        ? 'text-emerald-700'
                        : 'text-slate-400'
                  }`}
                >
                  {count > 0 ? `${count} Qs` : 'Open'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Slot Settings Bar */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-extrabold text-[#0E1324]">
              Slot {formatSlotCode(slotNumber)} Configuration
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                activeTest
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-[#F3F8FF] text-[#0E1324]'
              }`}
            >
              {activeTest
                ? `Created (${questions.length} Qs)`
                : 'Auto-creates on first question'}
            </span>
          </div>
          {activeTest && (
            <button
              type="button"
              disabled={savingMeta}
              onClick={handleSaveSlotMeta}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E1324] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{savingMeta ? 'Saving...' : 'Update Slot Settings'}</span>
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <AdminField label="Mock Title" className="lg:col-span-2">
            <input
              type="text"
              value={slotTitle}
              onChange={(e) => setSlotTitle(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0E1324]"
            />
          </AdminField>
          <AdminField label="Duration (Min)">
            <input
              type="number"
              min={1}
              value={durationMin}
              onChange={(e) => setDurationMin(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0E1324]"
            />
          </AdminField>
          <AdminField label="+ Marks">
            <input
              type="number"
              step="0.25"
              value={posMarks}
              onChange={(e) => setPosMarks(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0E1324]"
            />
          </AdminField>
          <AdminField label="- Negative">
            <input
              type="number"
              step="0.01"
              min={0}
              value={negMarks}
              onChange={(e) => setNegMarks(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0E1324]"
            />
          </AdminField>
          <AdminField label="Access & Status">
            <div className="flex h-[34px] items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0E1324]">
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={isFree}
                  onChange={(e) => setIsFree(e.target.checked)}
                  className="accent-[#FF6B00]"
                />
                Free
              </label>
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="accent-[#FF6B00]"
                />
                Live
              </label>
            </div>
          </AdminField>
        </div>
      </div>

      {/* Bulk Import Directly Into Slot */}
      <div className="space-y-3 rounded-2xl border border-blue-200 bg-[#F3F8FF] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0E1324]">
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              <span>
                Bulk Import JSON / CSV / XLSX into Slot {formatSlotCode(slotNumber)}
              </span>
            </h3>
            <p className="text-xs text-slate-600">
              Auto-creates this slot if empty and maps questions directly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadTemplate('csv')}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
            >
              <Download className="h-3.5 w-3.5 text-emerald-600" /> Sample CSV
            </button>
            <button
              type="button"
              onClick={() => downloadTemplate('json')}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
            >
              <FileJson className="h-3.5 w-3.5 text-[#FF6B00]" /> Sample JSON
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0E1324] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800">
              <Upload className="h-3.5 w-3.5" />
              <span>{bulkBusy ? 'Reading...' : 'Choose File'}</span>
              <input
                type="file"
                accept=".json,.csv,.xlsx,.xls"
                disabled={bulkBusy}
                onChange={handleBulkFileSelect}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {bulkPreviewRows.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-white p-3.5">
            <p className="text-xs font-bold text-emerald-700">
              {bulkPreviewRows.length} questions parsed from {bulkFileName}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setBulkPreviewRows([]);
                  setBulkFileName('');
                }}
                className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={handleConfirmBulkUpload}
                className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {bulkBusy
                  ? 'Uploading...'
                  : `Upload ${bulkPreviewRows.length} Questions →`}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Single Question in Slot */}
      <form
        onSubmit={handleSaveQuestion}
        className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#0E1324]">
            {editingQId
              ? `Edit Question in Slot ${formatSlotCode(slotNumber)}`
              : `Add Question Manually to Slot ${formatSlotCode(slotNumber)}`}
          </h3>
          {editingQId && (
            <button
              type="button"
              onClick={() => resetQuestionForm(questions.length + 1)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0E1324]"
            >
              <X className="h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <AdminField label="Section / Subject" required>
            <input
              type="text"
              required
              value={qSection}
              onChange={(e) => setQSection(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0E1324]"
            />
          </AdminField>
          <AdminField label="Chapter / Topic">
            <input
              type="text"
              value={qChapter}
              onChange={(e) => setQChapter(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0E1324]"
            />
          </AdminField>
          <AdminField label="Order #" required>
            <input
              type="number"
              min={1}
              required
              value={qOrder}
              onChange={(e) => setQOrder(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0E1324]"
            />
          </AdminField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <AdminField label="Question (English)" required>
            <textarea
              required
              rows={2}
              value={qEn}
              onChange={(e) => setQEn(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs text-[#0E1324]"
            />
          </AdminField>
          <AdminField label="Question (Hindi - Optional)">
            <textarea
              rows={2}
              value={qHi}
              onChange={(e) => setQHi(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs text-[#0E1324]"
            />
          </AdminField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase text-[#0E1324]">
              Options (English)
            </p>
            {optsEn.map((v, i) => (
              <input
                key={i}
                type="text"
                required
                value={v}
                onChange={(e) => {
                  const next = [...optsEn];
                  next[i] = e.target.value;
                  setOptsEn(next);
                }}
                placeholder={`Option ${String.fromCharCode(65 + i)}`}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#0E1324]"
              />
            ))}
          </div>
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase text-[#0E1324]">
              Options (Hindi - Optional)
            </p>
            {optsHi.map((v, i) => (
              <input
                key={i}
                type="text"
                value={v}
                onChange={(e) => {
                  const next = [...optsHi];
                  next[i] = e.target.value;
                  setOptsHi(next);
                }}
                placeholder={`Option ${String.fromCharCode(65 + i)} (Hindi)`}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#0E1324]"
              />
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <AdminField label="Correct Option" required>
            <select
              value={qCorrect}
              onChange={(e) => setQCorrect(Number(e.target.value))}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0E1324]"
            >
              <option value={0}>Option A</option>
              <option value={1}>Option B</option>
              <option value={2}>Option C</option>
              <option value={3}>Option D</option>
            </select>
          </AdminField>
          <AdminField label="Explanation (English)">
            <input
              type="text"
              value={expEn}
              onChange={(e) => setExpEn(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0E1324]"
            />
          </AdminField>
          <AdminField label="Explanation (Hindi - Optional)">
            <input
              type="text"
              value={expHi}
              onChange={(e) => setExpHi(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0E1324]"
            />
          </AdminField>
        </div>

        <button
          type="submit"
          disabled={savingQ}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-5 py-2 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>
            {savingQ
              ? 'Saving...'
              : editingQId
                ? 'Update Question'
                : `Add to Slot ${formatSlotCode(slotNumber)}`}
          </span>
        </button>
      </form>

      {/* Questions in Selected Slot */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0E1324]">
            Questions in Slot {formatSlotCode(slotNumber)} ({questions.length})
          </h3>
        </div>
        {loadingSlot ? (
          <p className="p-5 text-xs text-slate-500">Loading slot questions...</p>
        ) : questions.length === 0 ? (
          <p className="p-5 text-xs text-slate-500">
            No questions in Slot {formatSlotCode(slotNumber)} yet. Add manually or bulk import above.
          </p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {questions.map((q) => (
              <div
                key={q.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#FFF3EB] px-2 py-0.5 font-bold text-[#FF6B00]">
                      Q{q.question_order}
                    </span>
                    <span className="font-bold text-[#0E1324]">{q.section_name}</span>
                    <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                      Ans: {String.fromCharCode(65 + Number(q.correct_option))}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-slate-600">{q.question_en}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEditQuestion(q)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1 font-semibold text-[#0E1324] hover:border-[#FF6B00]"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(q)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-100"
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
  );
}
