'use client';

import { useState } from 'react';
import Link from 'next/link';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  Layers,
  Upload,
} from 'lucide-react';
import AdminField from '@/components/AdminField';
import {
  CSV_TEMPLATE_HEADERS,
  buildSampleCsvContent,
  validateImportRowsWithReport,
} from '@/lib/questionImport';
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
  exams = [],
  userRole = 'admin',
}) {
  const canPublish = canPublishQuestions(userRole);

  const [selectedExamIds, setSelectedExamIds] = useState([]);
  const [defaultSubject, setDefaultSubject] = useState('');
  const [defaultTopic, setDefaultTopic] = useState('');
  const [targetStatus, setTargetStatus] = useState(
    canPublish ? 'published' : 'pending_review'
  );
  const [skipDuplicates, setSkipDuplicates] = useState(true);

  const [fileName, setFileName] = useState('');
  const [validRows, setValidRows] = useState([]);
  const [errorRows, setErrorRows] = useState([]);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [report, setReport] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  function toggleExam(examId) {
    setSelectedExamIds((prev) =>
      prev.includes(examId)
        ? prev.filter((id) => id !== examId)
        : [...prev, examId]
    );
  }

  function handleDownloadXlsxTemplate() {
    const sampleData = [
      CSV_TEMPLATE_HEADERS.reduce((acc, col) => {
        const defaults = {
          section_name: 'Quantitative Aptitude',
          chapter_name: 'Percentage',
          topic_name: 'Basic Percentage',
          question_en: 'If 25% of a number is 75, what is 40% of that number?',
          question_hi: 'Optional Hindi text',
          option_a_en: '100',
          option_b_en: '120',
          option_c_en: '140',
          option_d_en: '150',
          option_a_hi: '100',
          option_b_hi: '120',
          option_c_hi: '140',
          option_d_hi: '150',
          correct_option: 'B',
          explanation_en: 'Number = 300, 40% of 300 = 120.',
          explanation_hi: 'Optional Hindi explanation',
          video_solution_url: '',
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
        const text = await file.text();
        const json = JSON.parse(text);
        parsedReport = validateImportRowsWithReport(json, { isJson: true });
      } else if (
        lower.endsWith('.csv') ||
        lower.endsWith('.xlsx') ||
        lower.endsWith('.xls')
      ) {
        let workbook;
        if (lower.endsWith('.csv')) {
          const text = await file.text();
          workbook = XLSX.read(text.replace(/^\uFEFF/, ''), { type: 'string' });
        } else {
          const buffer = await file.arrayBuffer();
          workbook = XLSX.read(buffer, { type: 'array' });
        }
        const sheetName = workbook.SheetNames?.[0];
        if (!sheetName) throw new Error('No worksheet found inside file.');
        const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
          defval: '',
        });
        parsedReport = validateImportRowsWithReport(rows, { isJson: false });
      } else {
        throw new Error('Please upload a .json, .csv, or .xlsx file.');
      }

      setFileName(file.name);
      setValidRows(parsedReport.validRows);
      setErrorRows(parsedReport.errorRows);
    } catch (err) {
      setErrorMsg(err.message || 'Could not parse file.');
      setValidRows([]);
      setErrorRows([]);
    } finally {
      setParsing(false);
    }
  }

  async function handleConfirmImport() {
    if (validRows.length === 0) return;
    setImporting(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/questions/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rows: validRows,
          examIds: selectedExamIds,
          defaultSubject,
          defaultTopic,
          targetStatus,
          skipDuplicates,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'Import failed.');
        return;
      }
      setReport(data);
      setValidRows([]);
      setErrorRows([]);
      setFileName('');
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
            <span>Guided Bulk Question Import Wizard</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload XLSX, CSV, or JSON sheets, map to one or multiple exams
            (#17), validate rows, and batch-import cleanly.
          </p>
        </div>

        <Link
          href="/admin/questions"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
        >
          <span>Back to Question Bank</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Step 1: Downloadable Templates */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <h2 className="text-base font-extrabold text-[#0E1324]">
          Step 1: Download Import Template
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Use any format below. Supports bilingual fields, shortcut tricks,
          formulas, difficulty, and PYQ tags.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleDownloadXlsxTemplate}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Download Excel (.xlsx) Template</span>
          </button>
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                'reemock-question-template.csv',
                buildSampleCsvContent(),
                'text/csv;charset=utf-8;'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
          >
            <Download className="h-4 w-4 text-[#FF6B00]" />
            <span>Download CSV Template</span>
          </button>
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                'reemock-question-template.json',
                JSON.stringify(JSON_SAMPLE, null, 2),
                'application/json'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
          >
            <FileJson className="h-4 w-4 text-blue-600" />
            <span>Download JSON Template</span>
          </button>
        </div>
      </section>

      {/* Step 2: Select Target Exams (#17) & Defaults */}
      <section className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0E1324]">
            <Layers className="h-4 w-4 text-[#FF6B00]" />
            <span>Step 2: Map Target Exams (#17) &amp; Defaults</span>
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            All imported questions will automatically share across your chosen
            exams without creating duplicate question records.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {exams.map((ex) => {
            const active = selectedExamIds.includes(ex.id);
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => toggleExam(ex.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324] hover:border-[#FF6B00]'
                }`}
              >
                {active && <Check className="h-3 w-3" />}
                <span>{ex.name}</span>
              </button>
            );
          })}
        </div>

        <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <AdminField
            label="Fallback Subject"
            helper="Used only when file rows omit section_name."
          >
            <input
              type="text"
              value={defaultSubject}
              onChange={(e) => setDefaultSubject(e.target.value)}
              placeholder="e.g. General Awareness"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
            />
          </AdminField>

          <AdminField
            label="Fallback Chapter / Topic"
            helper="Used when chapter_name is blank."
          >
            <input
              type="text"
              value={defaultTopic}
              onChange={(e) => setDefaultTopic(e.target.value)}
              placeholder="e.g. Indian Polity"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
            />
          </AdminField>

          <AdminField
            label="Import Workflow Status"
            helper={
              canPublish
                ? 'Admins/Owners can publish directly.'
                : 'Editors import to Pending Review.'
            }
          >
            <select
              value={targetStatus}
              onChange={(e) => setTargetStatus(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
            >
              {canPublish && <option value="published">Published Live</option>}
              {canPublish && <option value="approved">Approved</option>}
              <option value="pending_review">Pending Review</option>
              <option value="draft">Draft</option>
            </select>
          </AdminField>

          <AdminField
            label="Duplicate Protection"
            helper="Skips exact matching questions already in DB."
          >
            <label className="flex h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-bold text-[#0E1324]">
              <input
                type="checkbox"
                checked={skipDuplicates}
                onChange={(e) => setSkipDuplicates(e.target.checked)}
                className="h-4 w-4 accent-[#FF6B00]"
              />
              <span>Auto-Skip Duplicates</span>
            </label>
          </AdminField>
        </div>
      </section>

      {/* Step 3: Upload & Validate */}
      <section className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#0E1324]">
              Step 3: Upload &amp; Inspect Validation Preview
            </h2>
            <p className="text-xs text-slate-500">
              Preview valid vs flagged rows cleanly before writing to Supabase.
            </p>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0E1324] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1e293b]">
            <Upload className="h-4 w-4 text-[#FF6B00]" />
            <span>
              {parsing ? 'Validating File...' : 'Choose .xlsx / .csv / .json'}
            </span>
            <input
              type="file"
              accept=".json,.csv,.xlsx,.xls"
              disabled={parsing}
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
            {errorMsg}
          </div>
        )}

        {(validRows.length > 0 || errorRows.length > 0) && (
          <div className="space-y-4 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <span className="rounded-full bg-[#F8FAFC] px-3 py-1 text-[#0E1324]">
                  File: {fileName}
                </span>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">
                  {validRows.length} Valid Rows
                </span>
                <span className="rounded-full bg-rose-50 px-3 py-1 text-rose-700">
                  {errorRows.length} Error Rows
                </span>
              </div>

              <button
                type="button"
                disabled={importing || validRows.length === 0}
                onClick={handleConfirmImport}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#EA580C] disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {importing
                    ? 'Importing Batch...'
                    : `Import ${validRows.length} Valid Questions`}
                </span>
              </button>
            </div>

            {errorRows.length > 0 && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-rose-800">
                  <AlertTriangle className="h-4 w-4" />
                  Rows Skipped Due to Validation Errors (Showing up to 10):
                </p>
                <ul className="mt-2 space-y-1 text-xs text-rose-700">
                  {errorRows.slice(0, 10).map((err, i) => (
                    <li key={i}>
                      <strong>Row {err.rowNumber}:</strong> {err.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {validRows.length > 0 && (
              <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-xs font-bold text-[#0E1324]">
                  Preview of Valid Questions (First 5):
                </p>
                {validRows.slice(0, 5).map((r, i) => (
                  <p key={i} className="truncate text-xs text-slate-700">
                    <span className="font-bold text-[#FF6B00]">
                      [{r.section_name}]
                    </span>{' '}
                    {r.question_en}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        {report && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
            <p className="flex items-center gap-2 font-extrabold">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Import Completed Successfully!
            </p>
            <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold">
              <span>Inserted: {report.insertedCount} questions</span>
              <span>•</span>
              <span>Duplicates Skipped: {report.skippedDuplicates}</span>
              <span>•</span>
              <span>Mapped Across: {report.mappedExamCount} exam(s)</span>
              <span>•</span>
              <span>Status: {report.targetStatus}</span>
            </div>
            <Link
              href="/admin/questions"
              className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-[#FF6B00] hover:underline"
            >
              Open Question Bank →
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
