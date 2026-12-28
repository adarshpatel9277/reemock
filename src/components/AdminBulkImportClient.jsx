'use client';

import { Fragment, useMemo, useState } from 'react';
import Link from 'next/link';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronUp,
  Download,
  Edit3,
  FileJson,
  FileSpreadsheet,
  Layers,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import AdminField from '@/components/AdminField';
import {
  CSV_TEMPLATE_HEADERS,
  buildSampleCsvContent,
  validateImportRowsWithReport,
} from '@/lib/questionImport';
import { TOTAL_MOCK_SLOTS, formatSlotCode, getExamPatternPills } from '@/lib/catalogData';
import { canPublishQuestions } from '@/lib/rbac';

const JSON_SAMPLE = [
  {
    section_name: 'Quantitative Aptitude',
    chapter_name: 'Percentage',
    topic_name: 'Basic Ratio',
    difficulty: 'easy',
    question_en: 'If 25% of a number is 75, what is 40% of that number?',
    question_hi: 'Optional Hindi question text',
    options_en: ['100', '120', '140', '150'],
    options_hi: ['100', '120', '140', '150'],
    correct_option: 1,
    explanation_en: 'Number = 75 * 4 = 300. 40% of 300 = 120.',
    explanation_hi: 'Optional Hindi explanation text',
    shortcut_en: 'Multiply directly by 40/25 = 1.6 -> 75 * 1.6 = 120',
    formula: 'Value = (Given / Given%) * Target%',
    estimated_seconds: 30,
  },
];

function triggerDownload(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminBulkImportClient({
  initialCategories = [],
  initialExams = [],
  initialExamSubjects = [],
  initialSlotsIndex = {},
  userRole = 'admin',
}) {
  const canPublish = canPublishQuestions(userRole);

  // Step 1: Cascading Category -> Exam -> Subject selector
  const [selectedCatId, setSelectedCatId] = useState(initialCategories[0]?.id || '');
  const examsInCategory = useMemo(
    () =>
      selectedCatId
        ? initialExams.filter((ex) => ex.category_id === selectedCatId)
        : initialExams,
    [initialExams, selectedCatId]
  );
  const [selectedExamId, setSelectedExamId] = useState(
    initialExams.find((ex) => ex.category_id === initialCategories[0]?.id)?.id ||
      initialExams[0]?.id ||
      ''
  );
  const activeExam = useMemo(
    () => initialExams.find((ex) => ex.id === selectedExamId) || examsInCategory[0] || null,
    [initialExams, examsInCategory, selectedExamId]
  );
  const subjectsForExam = useMemo(
    () =>
      activeExam
        ? initialExamSubjects.filter((s) => s.exam_id === activeExam.id)
        : [],
    [initialExamSubjects, activeExam]
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState('full');
  const activeSubject = useMemo(
    () =>
      selectedSubjectId === 'full'
        ? null
        : subjectsForExam.find((s) => s.id === selectedSubjectId) || null,
    [selectedSubjectId, subjectsForExam]
  );

  // Step 2: 50-slot list state
  const [slotsIndex, setSlotsIndex] = useState(initialSlotsIndex);
  const [expandedSlot, setExpandedSlot] = useState(null);
  const [slotLoading, setSlotLoading] = useState(false);
  const [slotTest, setSlotTest] = useState(null);
  const [slotQuestions, setSlotQuestions] = useState([]);
  const [metaSaving, setMetaSaving] = useState(false);
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDuration, setMetaDuration] = useState(60);
  const [metaPos, setMetaPos] = useState(1);
  const [metaNeg, setMetaNeg] = useState(0);
  const [metaIsFree, setMetaIsFree] = useState(true);
  const [metaIsPublished, setMetaIsPublished] = useState(true);

  // Inline question create/edit form inside active slot
  const [editingQId, setEditingQId] = useState(null);
  const [qSection, setQSection] = useState('General');
  const [qChapter, setQChapter] = useState('');
  const [qOrder, setQOrder] = useState(1);
  const [qEn, setQEn] = useState('');
  const [qHi, setQHi] = useState('');
  const [optsEn, setOptsEn] = useState(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState(0);
  const [expEn, setExpEn] = useState('');
  const [savingQ, setSavingQ] = useState(false);

  // Step 3: Bottom Bulk Upload state
  const [targetSlotMode, setTargetSlotMode] = useState('1'); // '1'..'50' | 'bank'
  const [defaultSubject, setDefaultSubject] = useState('');
  const [defaultTopic, setDefaultTopic] = useState('');
  const [targetStatus, setTargetStatus] = useState(
    canPublish ? 'published' : 'pending_review'
  );
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [jsonPasteText, setJsonPasteText] = useState('');
  const [fileName, setFileName] = useState('');
  const [validRows, setValidRows] = useState([]);
  const [errorRows, setErrorRows] = useState([]);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [report, setReport] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const bucketKey = activeSubject ? activeSubject.id : 'full';
  const currentBucketSlots =
    (activeExam && slotsIndex[activeExam.id]?.[bucketKey]) || {};

  function notify(msg, isError = false) {
    if (isError) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  }

  function handleCategoryChange(nextCatId) {
    setSelectedCatId(nextCatId);
    const firstExam = initialExams.find((ex) => ex.category_id === nextCatId);
    setSelectedExamId(firstExam?.id || '');
    setSelectedSubjectId('full');
    setExpandedSlot(null);
    setSlotTest(null);
    setSlotQuestions([]);
  }

  function handleExamChange(nextExamId) {
    setSelectedExamId(nextExamId);
    setSelectedSubjectId('full');
    setExpandedSlot(null);
    setSlotTest(null);
    setSlotQuestions([]);
  }

  function handleSubjectChange(nextSubjId) {
    setSelectedSubjectId(nextSubjId);
    setExpandedSlot(null);
    setSlotTest(null);
    setSlotQuestions([]);
  }

  function updateLocalSlotEntry(slotNum, testObj, qCount) {
    if (!activeExam) return;
    setSlotsIndex((prev) => {
      const nextBucket = { ...(prev[activeExam.id]?.[bucketKey] || {}) };
      if (!testObj) {
        delete nextBucket[slotNum];
      } else {
        nextBucket[slotNum] = { ...testObj, questionCount: qCount };
      }
      return {
        ...prev,
        [activeExam.id]: {
          ...(prev[activeExam.id] || {}),
          [bucketKey]: nextBucket,
        },
      };
    });
  }

  function resetQuestionForm(nextOrder = 1) {
    setEditingQId(null);
    setQSection(activeSubject ? activeSubject.name : 'General');
    setQChapter('');
    setQOrder(nextOrder);
    setQEn('');
    setQHi('');
    setOptsEn(['', '', '', '']);
    setQCorrect(0);
    setExpEn('');
  }

  function getPatternDefaults() {
    let p = activeExam?.pattern_json;
    if (typeof p === 'string') {
      try {
        p = JSON.parse(p);
      } catch {
        p = {};
      }
    }
    return {
      duration: Number(p?.duration_minutes) || 60,
      pos: Number(p?.positive_marks) || 1,
      neg: Math.max(0, Number(p?.negative_marks ?? 0)),
    };
  }

  async function openSlotEditor(slotNum) {
    if (!activeExam) return;
    if (expandedSlot === slotNum) {
      setExpandedSlot(null);
      return;
    }

    setExpandedSlot(slotNum);
    setTargetSlotMode(String(slotNum));
    setSlotLoading(true);
    setErrorMsg('');
    const defs = getPatternDefaults();

    try {
      const params = new URLSearchParams({
        mode: 'slot_questions',
        examId: activeExam.id,
        slotNumber: String(slotNum),
      });
      if (activeSubject) params.set('examSubjectId', activeSubject.id);

      const res = await fetch(`/api/admin/mocks?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Could not load slot.', true);
        setSlotTest(null);
        setSlotQuestions([]);
        return;
      }

      const loadedTest = data.test || null;
      const loadedQs = Array.isArray(data.questions) ? data.questions : [];
      setSlotTest(loadedTest);
      setSlotQuestions(loadedQs);

      const defaultTitle = `${activeExam.name} — ${
        activeSubject ? activeSubject.name : 'Full-Length'
      } ${formatSlotCode(slotNum)}`;
      setMetaTitle(loadedTest?.title || defaultTitle);
      setMetaDuration(loadedTest?.duration_minutes ?? defs.duration);
      setMetaPos(loadedTest?.positive_marks ?? defs.pos);
      setMetaNeg(loadedTest?.negative_marks ?? defs.neg);
      setMetaIsFree(loadedTest ? loadedTest.is_free !== false : true);
      setMetaIsPublished(loadedTest ? loadedTest.is_published !== false : true);
      resetQuestionForm(loadedQs.length + 1);
    } catch {
      notify('Network error loading slot.', true);
    } finally {
      setSlotLoading(false);
    }
  }

  function getSlotMetaPayload() {
    return {
      title: metaTitle.trim(),
      subject_name: activeSubject ? activeSubject.name : null,
      duration_minutes: Math.max(1, Number(metaDuration) || 60),
      positive_marks: Number(metaPos) || 1,
      negative_marks: Math.max(0, Number(metaNeg ?? 0)),
      is_free: metaIsFree,
      is_published: metaIsPublished,
    };
  }

  async function handleSaveSlotMeta() {
    if (!slotTest?.id) return;
    setMetaSaving(true);
    try {
      const res = await fetch('/api/admin/mocks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'test',
          id: slotTest.id,
          payload: getSlotMetaPayload(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.test) {
        notify(data?.error || 'Could not update slot settings.', true);
        return;
      }
      setSlotTest(data.test);
      updateLocalSlotEntry(expandedSlot, data.test, slotQuestions.length);
      notify(`Updated Slot ${formatSlotCode(expandedSlot)} metadata.`);
    } finally {
      setMetaSaving(false);
    }
  }

  async function handleDeleteSlotMock(slotNum, slotInfo) {
    if (!slotInfo?.id) return;
    if (
      !window.confirm(
        `Delete "${slotInfo.title}" from Slot ${formatSlotCode(slotNum)}? This removes the mock and its linked question references.`
      )
    ) {
      return;
    }
    const res = await fetch(
      `/api/admin/mocks?kind=test&id=${encodeURIComponent(slotInfo.id)}`,
      { method: 'DELETE' }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      notify(data?.error || 'Could not delete mock.', true);
      return;
    }
    updateLocalSlotEntry(slotNum, null, 0);
    if (expandedSlot === slotNum) {
      setExpandedSlot(null);
      setSlotTest(null);
      setSlotQuestions([]);
    }
    notify(`Deleted mock from Slot ${formatSlotCode(slotNum)}.`);
  }

  async function handleSaveQuestion(e) {
    e.preventDefault();
    if (!activeExam || !expandedSlot) return;
    if (!qEn.trim()) {
      notify('Question text (English) is required.', true);
      return;
    }
    setSavingQ(true);
    try {
      const payload = {
        section_name: qSection.trim() || (activeSubject?.name || 'General'),
        chapter_name: qChapter.trim() || null,
        question_order: Math.max(1, Number(qOrder) || slotQuestions.length + 1),
        question_en: qEn.trim(),
        question_hi: qHi.trim() || null,
        options_en: optsEn.map((o) => String(o || '').trim()),
        options_hi: ['', '', '', ''],
        correct_option: Math.min(3, Math.max(0, Number(qCorrect) || 0)),
        explanation_en: expEn.trim() || null,
      };

      if (editingQId) {
        const res = await fetch('/api/admin/mocks', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: 'question', id: editingQId, payload }),
        });
        const data = await res.json();
        if (!res.ok || !data?.question) {
          notify(data?.error || 'Could not update question.', true);
          return;
        }
        setSlotQuestions((prev) =>
          prev.map((item) => (item.id === editingQId ? data.question : item))
        );
        notify('Updated question.');
        resetQuestionForm(slotQuestions.length + 1);
      } else {
        const res = await fetch('/api/admin/mocks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'slot_question',
            examId: activeExam.id,
            examSubjectId: activeSubject?.id || null,
            slotNumber: expandedSlot,
            slotMeta: getSlotMetaPayload(),
            payload,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.question) {
          notify(data?.error || 'Could not add question.', true);
          return;
        }
        const nextQs = [...slotQuestions, data.question];
        setSlotTest(data.test || slotTest);
        setSlotQuestions(nextQs);
        updateLocalSlotEntry(expandedSlot, data.test || slotTest, nextQs.length);
        notify(`Added question to Slot ${formatSlotCode(expandedSlot)}.`);
        resetQuestionForm(nextQs.length + 1);
      }
    } finally {
      setSavingQ(false);
    }
  }

  function startEditQuestion(q) {
    setEditingQId(q.id);
    setQSection(q.section_name || 'General');
    setQChapter(q.chapter_name || '');
    setQOrder(q.question_order || 1);
    setQEn(q.question_en || '');
    setQHi(q.question_hi || '');
    setOptsEn(
      Array.isArray(q.options_en) && q.options_en.length === 4
        ? q.options_en
        : ['', '', '', '']
    );
    setQCorrect(Number(q.correct_option ?? 0));
    setExpEn(q.explanation_en || '');
  }

  async function handleDeleteQuestion(q) {
    if (!window.confirm(`Delete Question #${q.question_order}?`)) return;
    const res = await fetch(
      `/api/admin/mocks?kind=question&id=${encodeURIComponent(q.id)}`,
      { method: 'DELETE' }
    );
    if (!res.ok) {
      notify('Could not delete question.', true);
      return;
    }
    const nextQs = slotQuestions.filter((item) => item.id !== q.id);
    setSlotQuestions(nextQs);
    if (slotTest) updateLocalSlotEntry(expandedSlot, slotTest, nextQs.length);
    if (editingQId === q.id) resetQuestionForm(nextQs.length + 1);
    notify('Deleted question.');
  }

  function handleDownloadXlsxTemplate() {
    const sampleData = [
      CSV_TEMPLATE_HEADERS.reduce((acc, col) => {
        const defaults = {
          section_name: activeSubject?.name || 'Quantitative Aptitude',
          chapter_name: 'Percentage',
          topic_name: 'Basic Percentage',
          question_en: 'If 25% of a number is 75, what is 40% of that number?',
          question_hi: 'Optional Hindi text',
          option_a_en: '100',
          option_b_en: '120',
          option_c_en: '140',
          option_d_en: '150',
          correct_option: 'B',
          explanation_en: 'Number = 300, 40% of 300 = 120.',
        };
        acc[col] = defaults[col] ?? '';
        return acc;
      }, {}),
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Questions');
    XLSX.writeFile(wb, 'reemock-question-template.xlsx');
  }

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setParsing(true);
    setErrorMsg('');
    setReport(null);

    try {
      const lower = file.name.toLowerCase();
      let parsedReport;
      if (lower.endsWith('.json')) {
        const json = JSON.parse(await file.text());
        parsedReport = validateImportRowsWithReport(json, { isJson: true });
      } else if (lower.endsWith('.csv') || lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
        let workbook;
        if (lower.endsWith('.csv')) {
          workbook = XLSX.read((await file.text()).replace(/^\uFEFF/, ''), { type: 'string' });
        } else {
          workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
        }
        const sheetName = workbook.SheetNames?.[0];
        if (!sheetName) throw new Error('No worksheet found inside file.');
        const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });
        parsedReport = validateImportRowsWithReport(rows, { isJson: false });
      } else {
        throw new Error('Please upload a .json, .csv, or .xlsx file.');
      }

      setFileName(file.name);
      setValidRows(parsedReport.validRows);
      setErrorRows(parsedReport.errorRows);
    } catch (err) {
      notify(err.message || 'Could not parse file.', true);
      setValidRows([]);
      setErrorRows([]);
    } finally {
      setParsing(false);
    }
  }

  function handleParsePastedJson() {
    setErrorMsg('');
    setReport(null);
    if (!jsonPasteText.trim()) {
      notify('Paste a JSON array of questions first.', true);
      return;
    }
    try {
      const json = JSON.parse(jsonPasteText);
      const parsedReport = validateImportRowsWithReport(json, { isJson: true });
      setFileName('Pasted JSON');
      setValidRows(parsedReport.validRows);
      setErrorRows(parsedReport.errorRows);
      notify(
        `Validated ${parsedReport.validRows.length} valid row(s) and ${parsedReport.errorRows.length} error row(s).`
      );
    } catch (err) {
      notify(`Invalid JSON: ${err.message}`, true);
      setValidRows([]);
      setErrorRows([]);
    }
  }

  async function handleConfirmImport() {
    if (validRows.length === 0) return;
    if (!activeExam) {
      notify('Select a Category and Target Exam in Step 1 first.', true);
      return;
    }

    setImporting(true);
    setErrorMsg('');
    try {
      if (targetSlotMode !== 'bank') {
        const slotNum = Number(targetSlotMode);
        const defs = getPatternDefaults();
        const existingSlot = currentBucketSlots[slotNum];
        const res = await fetch('/api/admin/mocks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'slot_question_bulk',
            examId: activeExam.id,
            examSubjectId: activeSubject?.id || null,
            slotNumber: slotNum,
            slotMeta: {
              title:
                existingSlot?.title ||
                `${activeExam.name} — ${activeSubject ? activeSubject.name : 'Full-Length'} ${formatSlotCode(slotNum)}`,
              subject_name: activeSubject?.name || defaultSubject || null,
              duration_minutes: existingSlot?.duration_minutes ?? defs.duration,
              positive_marks: existingSlot?.positive_marks ?? defs.pos,
              negative_marks: existingSlot?.negative_marks ?? defs.neg,
              is_free: existingSlot ? existingSlot.is_free !== false : true,
              is_published: targetStatus === 'published',
            },
            rows: validRows.map((row, idx) => ({
              ...row,
              question_order:
                Number(existingSlot?.questionCount || 0) + idx + 1,
              section_name:
                row.section_name && row.section_name !== 'General'
                  ? row.section_name
                  : activeSubject?.name || defaultSubject || 'General',
              chapter_name: row.chapter_name || defaultTopic || null,
            })),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          notify(data?.error || 'Slot bulk upload failed.', true);
          return;
        }
        const newTotal =
          Number(existingSlot?.questionCount || 0) + Number(data.insertedCount || 0);
        updateLocalSlotEntry(slotNum, data.test, newTotal);
        setReport({
          insertedCount: data.insertedCount,
          skippedDuplicates: 0,
          targetLabel: `${activeExam.name} • Slot ${formatSlotCode(slotNum)}`,
        });
        setValidRows([]);
        setErrorRows([]);
        setFileName('');
        setJsonPasteText('');
        if (expandedSlot === slotNum) {
          openSlotEditor(slotNum);
        }
        return;
      }

      const res = await fetch('/api/admin/questions/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rows: validRows,
          examIds: [activeExam.id],
          defaultSubject: defaultSubject || activeSubject?.name || '',
          defaultTopic,
          targetStatus,
          skipDuplicates,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Import failed.', true);
        return;
      }
      setReport({
        ...data,
        targetLabel: `${activeExam.name} Question Bank`,
      });
      setValidRows([]);
      setErrorRows([]);
      setFileName('');
      setJsonPasteText('');
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#0E1324]">
            <Upload className="h-6 w-6 text-[#FF6B00]" />
            <span>Bulk Import Wizard &amp; 50-Slot Mock Manager</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Select Category → Exam → Subject, manage all 50 mock slots inline, and bulk-upload JSON/CSV/XLSX directly into any slot.
          </p>
        </div>
        <Link
          href="/admin/questions"
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
        >
          <span>Back to Question Bank</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Step 1: Cascading Target Selector */}
      <section className="space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-[#0E1324]">
          <Layers className="h-4 w-4 text-[#FF6B00]" />
          <span>Step 1: Cascading Target Selector</span>
        </h2>

        <div className="grid gap-4 sm:grid-cols-3">
          <AdminField label="1. Category" required>
            <select
              value={selectedCatId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm font-bold text-[#0E1324]"
            >
              {initialCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </AdminField>

          <AdminField label="2. Target Exam" required>
            <select
              value={activeExam?.id || ''}
              onChange={(e) => handleExamChange(e.target.value)}
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm font-bold text-[#0E1324]"
            >
              {examsInCategory.length === 0 ? (
                <option value="">No exams in this category</option>
              ) : (
                examsInCategory.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))
              )}
            </select>
          </AdminField>

          <AdminField label="3. Subject / Section">
            <select
              value={selectedSubjectId}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm font-bold text-[#0E1324]"
            >
              <option value="full">All / Full-Length Mocks</option>
              {subjectsForExam.map((subj) => (
                <option key={subj.id} value={subj.id}>
                  {subj.name}
                </option>
              ))}
            </select>
          </AdminField>
        </div>

        {activeExam && getExamPatternPills(activeExam).length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span className="text-[11px] font-bold uppercase text-slate-400">Pattern Defaults:</span>
            {getExamPatternPills(activeExam).map((pill) => (
              <span
                key={pill}
                className="rounded border border-[#E2E8F0] bg-[#F3F8FF] px-2 py-0.5 text-[11px] font-bold text-[#0E1324]"
              >
                {pill}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Step 2: List-Wise 50 Mock Slots View */}
      <section className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-3">
          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-wide text-[#0E1324]">
              Step 2: 50 Mock Slots List ({activeExam?.name || 'No Exam'} — {activeSubject?.name || 'Full-Length'})
            </h2>
            <p className="text-xs text-slate-500">
              Click Add or Edit on any slot to configure metadata and add, edit, or delete individual questions inline.
            </p>
          </div>
          <span className="rounded bg-[#FFF7ED] px-2.5 py-1 text-xs font-bold text-[#FF6B00]">
            {Object.keys(currentBucketSlots).length} / {TOTAL_MOCK_SLOTS} Created
          </span>
        </div>

        {!activeExam ? (
          <p className="p-6 text-xs text-slate-500">
            Select a valid Category and Exam in Step 1 (or create one in Exam Hierarchy).
          </p>
        ) : (
          <div className="max-h-[540px] overflow-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 bg-[#F8FAFC] text-[11px] font-bold uppercase text-slate-600">
                <tr>
                  <th className="w-20 border border-[#E2E8F0] px-3 py-2">Slot</th>
                  <th className="w-24 border border-[#E2E8F0] px-3 py-2">Status</th>
                  <th className="border border-[#E2E8F0] px-3 py-2">Title</th>
                  <th className="w-24 border border-[#E2E8F0] px-3 py-2">Questions</th>
                  <th className="w-20 border border-[#E2E8F0] px-3 py-2">Access</th>
                  <th className="w-44 border border-[#E2E8F0] px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: TOTAL_MOCK_SLOTS }, (_, idx) => idx + 1).map((slotNum) => {
                  const info = currentBucketSlots[slotNum];
                  const qCount = Number(info?.questionCount || 0);
                  const isOpen = expandedSlot === slotNum;
                  const statusLabel = !info
                    ? 'Empty'
                    : info.is_published !== false
                      ? 'Live'
                      : 'Draft';

                  return (
                    <Fragment key={slotNum}>
                      <tr className={isOpen ? 'bg-[#FFF7ED]/60' : 'hover:bg-[#F8FAFC]'}>
                        <td className="border border-[#E2E8F0] px-3 py-1.5 font-mono font-bold text-[#0E1324]">
                          {formatSlotCode(slotNum)}
                        </td>
                        <td className="border border-[#E2E8F0] px-3 py-1.5">
                          <span
                            className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                              statusLabel === 'Live'
                                ? 'bg-emerald-50 text-emerald-700'
                                : statusLabel === 'Draft'
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {statusLabel}
                          </span>
                        </td>
                        <td className="border border-[#E2E8F0] px-3 py-1.5 font-semibold text-[#0E1324]">
                          {info?.title || <span className="font-normal text-slate-400">Open Slot (auto-creates on add)</span>}
                        </td>
                        <td className="border border-[#E2E8F0] px-3 py-1.5 font-bold text-[#0E1324]">
                          {info ? `${qCount} Qs` : '—'}
                        </td>
                        <td className="border border-[#E2E8F0] px-3 py-1.5">
                          {info ? (
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                                info.is_free !== false
                                  ? 'bg-blue-50 text-blue-700'
                                  : 'bg-orange-50 text-[#FF6B00]'
                              }`}
                            >
                              {info.is_free !== false ? 'Free' : 'Paid'}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="border border-[#E2E8F0] px-3 py-1.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openSlotEditor(slotNum)}
                              className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
                            >
                              {isOpen ? (
                                <ChevronUp className="h-3 w-3" />
                              ) : info ? (
                                <Edit3 className="h-3 w-3" />
                              ) : (
                                <Plus className="h-3 w-3" />
                              )}
                              <span>{isOpen ? 'Close' : info ? 'Edit / Qs' : 'Add'}</span>
                            </button>
                            {info && (
                              <button
                                type="button"
                                onClick={() => handleDeleteSlotMock(slotNum, info)}
                                className="inline-flex items-center rounded border border-rose-200 bg-rose-50 p-1 text-rose-700 hover:bg-rose-100"
                                title="Delete mock"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {isOpen && (
                        <tr>
                          <td colSpan={6} className="border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                            {slotLoading ? (
                              <div className="flex items-center gap-2 text-xs text-slate-500">
                                <Loader2 className="h-4 w-4 animate-spin text-[#FF6B00]" />
                                <span>Loading Slot {formatSlotCode(slotNum)}...</span>
                              </div>
                            ) : (
                              <div className="space-y-4">
                                {/* Metadata row */}
                                <div className="grid gap-3 rounded-md border border-[#E2E8F0] bg-white p-3 sm:grid-cols-6">
                                  <div className="sm:col-span-2">
                                    <label className="text-[10px] font-bold uppercase text-slate-500">Mock Title</label>
                                    <input
                                      type="text"
                                      value={metaTitle}
                                      onChange={(e) => setMetaTitle(e.target.value)}
                                      className="mt-1 w-full rounded border border-[#E2E8F0] px-2.5 py-1.5 text-xs text-[#0E1324]"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[10px] font-bold uppercase text-slate-500">Minutes</label>
                                    <input
                                      type="number"
                                      min={1}
                                      value={metaDuration}
                                      onChange={(e) => setMetaDuration(e.target.value)}
                                      className="mt-1 w-full rounded border border-[#E2E8F0] px-2.5 py-1.5 text-xs text-[#0E1324]"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[10px] font-bold uppercase text-slate-500">+ / - Marks</label>
                                    <div className="mt-1 flex gap-1">
                                      <input
                                        type="number"
                                        step="0.25"
                                        value={metaPos}
                                        onChange={(e) => setMetaPos(e.target.value)}
                                        className="w-1/2 rounded border border-[#E2E8F0] px-2 py-1.5 text-xs"
                                      />
                                      <input
                                        type="number"
                                        step="0.05"
                                        value={metaNeg}
                                        onChange={(e) => setMetaNeg(e.target.value)}
                                        className="w-1/2 rounded border border-[#E2E8F0] px-2 py-1.5 text-xs"
                                      />
                                    </div>
                                  </div>
                                  <div className="flex flex-col justify-end gap-1.5 text-[11px] font-semibold">
                                    <label className="flex items-center gap-1.5">
                                      <input
                                        type="checkbox"
                                        checked={metaIsFree}
                                        onChange={(e) => setMetaIsFree(e.target.checked)}
                                        className="accent-[#FF6B00]"
                                      />
                                      <span>Free Mock</span>
                                    </label>
                                    <label className="flex items-center gap-1.5">
                                      <input
                                        type="checkbox"
                                        checked={metaIsPublished}
                                        onChange={(e) => setMetaIsPublished(e.target.checked)}
                                        className="accent-[#FF6B00]"
                                      />
                                      <span>Published</span>
                                    </label>
                                  </div>
                                  <div className="flex items-end">
                                    {slotTest ? (
                                      <button
                                        type="button"
                                        disabled={metaSaving}
                                        onClick={handleSaveSlotMeta}
                                        className="w-full rounded bg-[#0E1324] px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                                      >
                                        {metaSaving ? 'Saving...' : 'Save Meta'}
                                      </button>
                                    ) : (
                                      <span className="text-[11px] text-slate-400">Add a Q below to create</span>
                                    )}
                                  </div>
                                </div>

                                {/* Add/Edit Question inline */}
                                <form onSubmit={handleSaveQuestion} className="space-y-2.5 rounded-md border border-[#E2E8F0] bg-white p-3">
                                  <div className="flex items-center justify-between">
                                    <p className="text-xs font-bold text-[#0E1324]">
                                      {editingQId ? `Edit Question #${qOrder}` : `Add Question to Slot ${formatSlotCode(slotNum)}`}
                                    </p>
                                    {editingQId && (
                                      <button
                                        type="button"
                                        onClick={() => resetQuestionForm(slotQuestions.length + 1)}
                                        className="text-[11px] font-semibold text-slate-500 hover:text-[#0E1324]"
                                      >
                                        Cancel Edit
                                      </button>
                                    )}
                                  </div>
                                  <div className="grid gap-2 sm:grid-cols-4">
                                    <input
                                      type="text"
                                      value={qSection}
                                      onChange={(e) => setQSection(e.target.value)}
                                      placeholder="Section / Subject"
                                      className="rounded border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
                                    />
                                    <input
                                      type="text"
                                      value={qChapter}
                                      onChange={(e) => setQChapter(e.target.value)}
                                      placeholder="Chapter / Topic"
                                      className="rounded border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
                                    />
                                    <input
                                      type="number"
                                      min={1}
                                      value={qOrder}
                                      onChange={(e) => setQOrder(e.target.value)}
                                      placeholder="Order #"
                                      className="rounded border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
                                    />
                                    <select
                                      value={qCorrect}
                                      onChange={(e) => setQCorrect(Number(e.target.value))}
                                      className="rounded border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-bold"
                                    >
                                      <option value={0}>Correct: A</option>
                                      <option value={1}>Correct: B</option>
                                      <option value={2}>Correct: C</option>
                                      <option value={3}>Correct: D</option>
                                    </select>
                                  </div>
                                  <textarea
                                    rows={2}
                                    required
                                    value={qEn}
                                    onChange={(e) => setQEn(e.target.value)}
                                    placeholder="Question text (English)..."
                                    className="w-full rounded border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
                                  />
                                  <div className="grid gap-2 sm:grid-cols-4">
                                    {['A', 'B', 'C', 'D'].map((label, optIdx) => (
                                      <input
                                        key={label}
                                        type="text"
                                        required
                                        value={optsEn[optIdx]}
                                        onChange={(e) => {
                                          const next = [...optsEn];
                                          next[optIdx] = e.target.value;
                                          setOptsEn(next);
                                        }}
                                        placeholder={`Option ${label}`}
                                        className="rounded border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
                                      />
                                    ))}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <input
                                      type="text"
                                      value={expEn}
                                      onChange={(e) => setExpEn(e.target.value)}
                                      placeholder="Explanation (optional)"
                                      className="min-w-[200px] flex-1 rounded border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
                                    />
                                    <button
                                      type="submit"
                                      disabled={savingQ}
                                      className="rounded bg-[#FF6B00] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-50"
                                    >
                                      {savingQ ? 'Saving...' : editingQId ? 'Update Question' : 'Add Question'}
                                    </button>
                                  </div>
                                </form>

                                {/* Existing questions in slot */}
                                <div className="rounded-md border border-[#E2E8F0] bg-white">
                                  <div className="border-b border-[#E2E8F0] px-3 py-2 text-[11px] font-bold uppercase text-slate-500">
                                    Questions in Slot {formatSlotCode(slotNum)} ({slotQuestions.length})
                                  </div>
                                  {slotQuestions.length === 0 ? (
                                    <p className="p-3 text-xs text-slate-400">No questions yet.</p>
                                  ) : (
                                    <div className="max-h-60 divide-y divide-slate-100 overflow-y-auto">
                                      {slotQuestions.map((q) => (
                                        <div key={q.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                                          <div className="min-w-0 flex-1">
                                            <span className="mr-2 font-mono font-bold text-[#FF6B00]">Q{q.question_order}</span>
                                            <span className="truncate text-[#0E1324]">{q.question_en}</span>
                                          </div>
                                          <div className="flex shrink-0 items-center gap-1.5">
                                            <button
                                              type="button"
                                              onClick={() => startEditQuestion(q)}
                                              className="rounded border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-bold hover:border-[#FF6B00]"
                                            >
                                              Edit
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteQuestion(q)}
                                              className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700"
                                            >
                                              Del
                                            </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Step 3: Bottom Bulk Upload Section */}
      <section className="space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#0E1324]">
              Step 3: Bulk Upload (File or Paste JSON)
            </h2>
            <p className="text-xs text-slate-500">
              Automatically maps uploaded questions to{' '}
              <strong>{activeExam?.name || 'selected exam'}</strong> →{' '}
              <strong>{activeSubject?.name || 'Full-Length'}</strong>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadXlsxTemplate}
              className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-800"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> XLSX
            </button>
            <button
              type="button"
              onClick={() =>
                triggerDownload('reemock-question-template.csv', buildSampleCsvContent(), 'text/csv;charset=utf-8;')
              }
              className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-bold text-[#0E1324]"
            >
              <Download className="h-3.5 w-3.5 text-[#FF6B00]" /> CSV
            </button>
            <button
              type="button"
              onClick={() =>
                triggerDownload('reemock-question-template.json', JSON.stringify(JSON_SAMPLE, null, 2), 'application/json')
              }
              className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-bold text-[#0E1324]"
            >
              <FileJson className="h-3.5 w-3.5 text-blue-600" /> JSON
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AdminField label="Target Slot" required>
            <select
              value={targetSlotMode}
              onChange={(e) => setTargetSlotMode(e.target.value)}
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0E1324]"
            >
              <option value="bank">Question Bank Only (No Slot)</option>
              {Array.from({ length: TOTAL_MOCK_SLOTS }, (_, i) => i + 1).map((n) => (
                <option key={n} value={String(n)}>
                  Slot {formatSlotCode(n)}{currentBucketSlots[n] ? ` (${currentBucketSlots[n].questionCount || 0} Qs)` : ' (Empty)'}
                </option>
              ))}
            </select>
          </AdminField>

          <AdminField label="Fallback Subject">
            <input
              type="text"
              value={defaultSubject}
              onChange={(e) => setDefaultSubject(e.target.value)}
              placeholder={activeSubject?.name || 'e.g. Quantitative Aptitude'}
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0E1324]"
            />
          </AdminField>

          <AdminField label="Fallback Topic">
            <input
              type="text"
              value={defaultTopic}
              onChange={(e) => setDefaultTopic(e.target.value)}
              placeholder="e.g. Percentage"
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0E1324]"
            />
          </AdminField>

          <AdminField label="Status & Duplicates">
            <div className="flex gap-2">
              <select
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value)}
                className="flex-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-2 text-xs text-[#0E1324]"
              >
                {canPublish && <option value="published">Published</option>}
                {canPublish && <option value="approved">Approved</option>}
                <option value="pending_review">Pending</option>
                <option value="draft">Draft</option>
              </select>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                  className="accent-[#FF6B00]"
                />
                <span>Dedup</span>
              </label>
            </div>
          </AdminField>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col justify-center gap-2 rounded-md border border-dashed border-slate-300 bg-[#F8FAFC] p-5 text-center">
            <p className="text-xs font-bold text-[#0E1324]">Upload .json, .csv, or .xlsx</p>
            <label className="mx-auto inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#0E1324] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800">
              <Upload className="h-4 w-4 text-[#FF6B00]" />
              <span>{parsing ? 'Validating...' : 'Choose File'}</span>
              <input
                type="file"
                accept=".json,.csv,.xlsx,.xls"
                disabled={parsing}
                onChange={handleFileSelect}
                className="hidden"
              />
            </label>
          </div>

          <div className="space-y-2">
            <textarea
              rows={4}
              value={jsonPasteText}
              onChange={(e) => setJsonPasteText(e.target.value)}
              placeholder='Or paste JSON array directly: [{"question_en":"...","options_en":["A","B","C","D"],"correct_option":0}]'
              className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 font-mono text-[11px] text-[#0E1324]"
            />
            <button
              type="button"
              onClick={handleParsePastedJson}
              className="rounded-md border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
            >
              Validate Pasted JSON
            </button>
          </div>
        </div>

        {(validRows.length > 0 || errorRows.length > 0) && (
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <span className="rounded bg-[#F8FAFC] px-2.5 py-1 text-[#0E1324]">{fileName}</span>
                <span className="rounded bg-emerald-50 px-2.5 py-1 text-emerald-700">{validRows.length} Valid</span>
                <span className="rounded bg-rose-50 px-2.5 py-1 text-rose-700">{errorRows.length} Errors</span>
              </div>
              <button
                type="button"
                disabled={importing || validRows.length === 0}
                onClick={handleConfirmImport}
                className="inline-flex items-center gap-2 rounded-md bg-[#FF6B00] px-5 py-2 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {importing
                    ? 'Saving...'
                    : `Save ${validRows.length} Questions to ${targetSlotMode === 'bank' ? 'Bank' : `Slot ${formatSlotCode(targetSlotMode)}`}`}
                </span>
              </button>
            </div>

            {errorRows.length > 0 && (
              <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <p className="flex items-center gap-1 font-bold">
                  <AlertTriangle className="h-3.5 w-3.5" /> Validation errors (first 10):
                </p>
                <ul className="mt-1 space-y-0.5">
                  {errorRows.slice(0, 10).map((err, i) => (
                    <li key={i}>
                      <strong>Row {err.rowNumber}:</strong> {err.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {report && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
            Imported <strong>{report.insertedCount}</strong> question(s) into{' '}
            <strong>{report.targetLabel}</strong>
            {report.skippedDuplicates > 0 ? ` (${report.skippedDuplicates} duplicates skipped)` : ''}.
          </div>
        )}
      </section>
    </div>
  );
}
