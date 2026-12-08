'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  ExternalLink,
  FileText,
  Filter,
  Lock,
  Play,
} from 'lucide-react';

export default function PyqLibraryClient({ exams, materials, pyqMocks }) {
  const [activeTab, setActiveTab] = useState('pdfs');
  const [examFilter, setExamFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [shiftFilter, setShiftFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');

  const filterOptions = useMemo(() => {
    const years = new Set();
    const shifts = new Set();
    const subjects = new Set();

    materials.forEach((m) => {
      if (m.year) years.add(String(m.year));
      if (m.shift) shifts.add(m.shift);
      if (m.subject) subjects.add(m.subject);
    });
    pyqMocks.forEach((t) => {
      if (t.year) years.add(String(t.year));
      if (t.shift) shifts.add(t.shift);
    });

    return {
      years: Array.from(years).sort((a, b) => Number(b) - Number(a)),
      shifts: Array.from(shifts).sort(),
      subjects: Array.from(subjects).sort(),
    };
  }, [materials, pyqMocks]);

  const filteredMaterials = useMemo(() => {
    return materials.filter((item) => {
      if (examFilter !== 'all' && item.exam_id !== examFilter) return false;
      if (yearFilter !== 'all' && String(item.year) !== yearFilter) return false;
      if (shiftFilter !== 'all' && item.shift !== shiftFilter) return false;
      if (subjectFilter !== 'all' && item.subject !== subjectFilter)
        return false;
      return true;
    });
  }, [materials, examFilter, yearFilter, shiftFilter, subjectFilter]);

  const filteredMocks = useMemo(() => {
    return pyqMocks.filter((item) => {
      if (examFilter !== 'all' && item.exam_id !== examFilter) return false;
      if (yearFilter !== 'all' && String(item.year) !== yearFilter) return false;
      if (shiftFilter !== 'all' && item.shift !== shiftFilter) return false;
      return true;
    });
  }, [pyqMocks, examFilter, yearFilter, shiftFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          PYQ Library
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Download shift-wise Previous Year Question PDFs or attempt them as
          timed bilingual CBT mocks.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('pdfs')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'pdfs'
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>PYQ PDF Materials ({filteredMaterials.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('mocks')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'mocks'
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          <Play className="h-4 w-4" />
          <span>Attempt PYQ as Mock ({filteredMocks.length})</span>
        </button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-400">
            <Filter className="h-3 w-3" /> Exam
          </label>
          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Exams</option>
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-400">
            Year
          </label>
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Years</option>
            {filterOptions.years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-400">
            Shift
          </label>
          <select
            value={shiftFilter}
            onChange={(e) => setShiftFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Shifts</option>
            {filterOptions.shifts.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-400">
            Subject {activeTab === 'mocks' ? '(PDF tab)' : ''}
          </label>
          <select
            value={subjectFilter}
            disabled={activeTab === 'mocks'}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none disabled:opacity-50"
          >
            <option value="all">All Subjects</option>
            {filterOptions.subjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results */}
      {activeTab === 'pdfs' ? (
        filteredMaterials.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMaterials.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-indigo-300">
                      {item.examName || 'Exam PYQ'}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                        item.is_free
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : item.unlocked
                            ? 'bg-indigo-500/20 text-indigo-300'
                            : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {item.is_free
                        ? 'FREE'
                        : item.unlocked
                          ? 'UNLOCKED'
                          : 'PREMIUM'}
                    </span>
                  </div>
                  <h3 className="mt-2 font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    {[item.year, item.shift, item.subject]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                </div>

                {item.unlocked && item.pdf_url ? (
                  <a
                    href={item.pdf_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Open / Download PDF</span>
                  </a>
                ) : (
                  <Link
                    href="/batches"
                    className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-500/20"
                  >
                    <Lock className="h-4 w-4" />
                    <span>Unlock via Batch</span>
                  </Link>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
            No PYQ PDFs match the selected filters.
          </div>
        )
      ) : filteredMocks.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMocks.map((test) => (
            <div
              key={test.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-indigo-300">
                    {test.examName || 'PYQ Mock'}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                      test.is_free
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : test.unlocked
                          ? 'bg-indigo-500/20 text-indigo-300'
                          : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {test.is_free
                      ? 'FREE'
                      : test.unlocked
                        ? 'UNLOCKED'
                        : 'PREMIUM'}
                  </span>
                </div>
                <h3 className="mt-2 font-semibold text-white">{test.title}</h3>
                <p className="mt-1 text-xs text-slate-400">
                  {[test.year, test.shift].filter(Boolean).join(' • ')}
                </p>
                <div className="mt-3 flex items-center gap-4 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {test.duration_minutes} min
                  </span>
                  <span>
                    +{test.positive_marks} / -{test.negative_marks}
                  </span>
                </div>
              </div>

              {test.unlocked ? (
                <Link
                  href={`/test/${test.id}`}
                  className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
                >
                  <Play className="h-4 w-4" />
                  <span>Attempt PYQ Mock</span>
                </Link>
              ) : (
                <Link
                  href="/batches"
                  className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-500/20"
                >
                  <Lock className="h-4 w-4" />
                  <span>Unlock via Batch</span>
                </Link>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          No PYQ mocks match the selected filters.
        </div>
      )}
    </div>
  );
}
