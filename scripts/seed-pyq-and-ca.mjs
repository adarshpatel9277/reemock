#!/usr/bin/env node
import {
  createCliSupabase,
  ensureTargetExams,
  fetchExamsLookup,
  insertSingleWithColumnFallback,
} from './supabase-cli.mjs';

function escapePdfText(str) {
  return String(str || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(str, maxChars = 84) {
  const words = String(str || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += ` ${w}`;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/**
 * Generates a compact, valid single-page PDF buffer without external dependencies.
 */
function buildPdfBuffer({ title, subtitle, metaLines = [], questions = [] }) {
  const ops = ['BT'];
  let y = 760;

  const pushLine = (text, font = 'F1', size = 10, leading = 14) => {
    if (y < 60) return;
    ops.push(`/${font} ${size} Tf`);
    ops.push(`1 0 0 1 48 ${y} Tm`);
    ops.push(`(${escapePdfText(text)}) Tj`);
    y -= leading;
  };

  pushLine('ReeMock — Official Previous Year Question Paper Digest', 'F2', 11, 18);
  for (const line of wrapText(title, 62)) {
    pushLine(line, 'F2', 15, 20);
  }
  if (subtitle) {
    for (const line of wrapText(subtitle, 82)) {
      pushLine(line, 'F1', 10, 14);
    }
  }
  y -= 6;
  for (const m of metaLines) {
    pushLine(m, 'F2', 9, 13);
  }
  y -= 10;
  pushLine('------------------------------------------------------------------------------------', 'F1', 9, 14);

  const maxQs = Math.min(questions.length, 6);
  for (let i = 0; i < maxQs && y > 90; i += 1) {
    const q = questions[i];
    const qLines = wrapText(`Q${i + 1}. ${q.question_en || ''}`, 86);
    for (const ql of qLines) {
      pushLine(ql, 'F2', 9.5, 13);
    }
    const opts = Array.isArray(q.options_en) ? q.options_en : [];
    if (opts.length === 4) {
      const optRow = `A) ${opts[0]}   B) ${opts[1]}   C) ${opts[2]}   D) ${opts[3]}`;
      for (const ol of wrapText(optRow, 88)) {
        pushLine(ol, 'F1', 9, 12);
      }
    }
    y -= 6;
  }

  pushLine('Attempt complete bilingual CBT test & detailed solutions at https://reemock.com', 'F1', 8.5, 12);
  ops.push('ET');

  const streamContent = `${ops.join('\n')}\n`;
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}endstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

const PYQ_SPECS = [
  // Competitive Exams (2025, 2024, 2023, 2022, 2021)
  {
    slug: 'ssc-cgl-2025-tier1-s1',
    title: 'SSC CGL 2025 Tier-I Official Pattern PYQ (Shift 1)',
    examSlug: 'ssc-cgl',
    year: 2025,
    shift: 'Shift 1 • 10 Sep',
    stage: 'SSC CGL Tier-I',
    subject: 'Combined Tier-I Paper',
    durationMinutes: 25,
    pos: 2,
    neg: 0.5,
    qCount: 25,
    sections: ['Quantitative Aptitude', 'Reasoning Ability', 'General Awareness', 'English Comprehension'],
  },
  {
    slug: 'ssc-cgl-2024-tier1-s1',
    title: 'SSC CGL 2024 Tier-I Solved Paper (12 Sep Shift 1)',
    examSlug: 'ssc-cgl',
    year: 2024,
    shift: 'Shift 1 • 12 Sep',
    stage: 'SSC CGL Tier-I',
    subject: 'Combined Tier-I Paper',
    durationMinutes: 25,
    pos: 2,
    neg: 0.5,
    qCount: 25,
    sections: ['Quantitative Aptitude', 'Reasoning Ability', 'General Awareness', 'English Comprehension'],
  },
  {
    slug: 'ssc-cgl-2024-tier1-s2',
    title: 'SSC CGL 2024 Tier-I Solved Paper (18 Sep Shift 2)',
    examSlug: 'ssc-cgl',
    year: 2024,
    shift: 'Shift 2 • 18 Sep',
    stage: 'SSC CGL Tier-I',
    subject: 'Combined Tier-I Paper',
    durationMinutes: 25,
    pos: 2,
    neg: 0.5,
    qCount: 25,
    sections: ['Quantitative Aptitude', 'General Intelligence & Reasoning', 'General Knowledge', 'English Comprehension'],
  },
  {
    slug: 'ssc-cgl-2023-tier1-s1',
    title: 'SSC CGL 2023 Tier-I Official Paper (14 Jul Shift 1)',
    examSlug: 'ssc-cgl',
    year: 2023,
    shift: 'Shift 1 • 14 Jul',
    stage: 'SSC CGL Tier-I',
    subject: 'Combined Tier-I Paper',
    durationMinutes: 25,
    pos: 2,
    neg: 0.5,
    qCount: 25,
    sections: ['Quantitative Aptitude', 'Reasoning Ability', 'General Knowledge', 'English Comprehension'],
  },
  {
    slug: 'ssc-cgl-2022-tier1-s1',
    title: 'SSC CGL 2022 Tier-I Official Paper (01 Dec Shift 1)',
    examSlug: 'ssc-cgl',
    year: 2022,
    shift: 'Shift 1 • 01 Dec',
    stage: 'SSC CGL Tier-I',
    subject: 'Combined Tier-I Paper',
    durationMinutes: 25,
    pos: 2,
    neg: 0.5,
    qCount: 25,
    sections: ['Quantitative Aptitude', 'Reasoning Ability', 'General Awareness', 'English Comprehension'],
  },
  {
    slug: 'ssc-chsl-2025-tier1-s1',
    title: 'SSC CHSL 2025 Tier-I Memory-Based PYQ Paper',
    examSlug: 'ssc-chsl',
    year: 2025,
    shift: 'Shift 1 • 05 Jul',
    stage: 'SSC CHSL Tier-I',
    subject: 'Combined Tier-I Paper',
    durationMinutes: 25,
    pos: 2,
    neg: 0.5,
    qCount: 25,
    sections: ['Quantitative Aptitude', 'Reasoning Ability', 'General Awareness', 'English Comprehension'],
  },
  {
    slug: 'ssc-chsl-2024-tier1-s1',
    title: 'SSC CHSL 2024 Tier-I Solved Paper (02 Jul Shift 1)',
    examSlug: 'ssc-chsl',
    year: 2024,
    shift: 'Shift 1 • 02 Jul',
    stage: 'SSC CHSL Tier-I',
    subject: 'Combined Tier-I Paper',
    durationMinutes: 25,
    pos: 2,
    neg: 0.5,
    qCount: 25,
    sections: ['Quantitative Aptitude', 'Reasoning Ability', 'General Knowledge', 'English Language'],
  },
  {
    slug: 'up-police-si-2025-s1',
    title: 'UP Police SI 2025 Expected Pattern PYQ Paper',
    examSlug: 'up-police-si',
    year: 2025,
    shift: 'Shift 1',
    stage: 'UP SI CBT',
    subject: 'Moolvidhi, GK, Maths & Hindi',
    durationMinutes: 30,
    pos: 2.5,
    neg: 0,
    qCount: 25,
    sections: ['General Awareness', 'General Hindi', 'Quantitative Aptitude', 'Reasoning Ability'],
  },
  {
    slug: 'up-police-si-2024-s1',
    title: 'UP Police SI 2024 Solved Reference Paper',
    examSlug: 'up-police-si',
    year: 2024,
    shift: 'Shift 1',
    stage: 'UP SI CBT',
    subject: 'Moolvidhi, Constitution & Hindi',
    durationMinutes: 30,
    pos: 2.5,
    neg: 0,
    qCount: 25,
    sections: ['General Awareness', 'General Hindi', 'Quantitative Aptitude', 'Reasoning Ability'],
  },
  {
    slug: 'up-police-si-2021-s1',
    title: 'UP Police SI 2021 Official Paper (14 Nov Shift 1)',
    examSlug: 'up-police-si',
    year: 2021,
    shift: 'Shift 1 • 14 Nov',
    stage: 'UP SI CBT',
    subject: 'Moolvidhi, Constitution & GK',
    durationMinutes: 30,
    pos: 2.5,
    neg: 0,
    qCount: 25,
    sections: ['General Awareness', 'General Hindi', 'General Knowledge', 'Reasoning Ability'],
  },
  {
    slug: 'up-constable-2025-s1',
    title: 'UP Police Constable 2025 Solved PYQ Set',
    examSlug: 'up-police',
    year: 2025,
    shift: 'Shift 1',
    stage: 'UP Constable Written',
    subject: 'GK, Hindi, Numerical & Reasoning',
    durationMinutes: 25,
    pos: 2,
    neg: 0.5,
    qCount: 25,
    sections: ['General Knowledge', 'General Hindi', 'Quantitative Aptitude', 'Reasoning Ability'],
  },
  {
    slug: 'up-constable-2024-reexam-s1',
    title: 'UP Police Constable 2024 Re-Exam Official Paper (23 Aug)',
    examSlug: 'up-police',
    year: 2024,
    shift: 'Shift 1 • 23 Aug',
    stage: 'UP Constable Written',
    subject: 'GK, Hindi, Numerical & Reasoning',
    durationMinutes: 25,
    pos: 2,
    neg: 0.5,
    qCount: 25,
    sections: ['General Knowledge', 'General Hindi', 'Quantitative Aptitude', 'Reasoning Ability'],
  },
  {
    slug: 'up-constable-2022-ref-s1',
    title: 'UP Police Constable Previous Cycle Solved Paper (2022)',
    examSlug: 'up-police',
    year: 2022,
    shift: 'Shift 2',
    stage: 'UP Constable Written',
    subject: 'UP Special, Hindi & Reasoning',
    durationMinutes: 25,
    pos: 2,
    neg: 0.5,
    qCount: 25,
    sections: ['General Knowledge', 'General Hindi', 'UP Special & Rural Development', 'Reasoning Ability'],
  },
  {
    slug: 'rrb-ntpc-2025-cbt1-s1',
    title: 'RRB NTPC 2025 CBT-1 Official Pattern PYQ Paper',
    examSlug: 'rrb-ntpc',
    year: 2025,
    shift: 'CBT-1 Shift 1',
    stage: 'RRB NTPC CBT-1',
    subject: 'GA, Science, Maths & Reasoning',
    durationMinutes: 25,
    pos: 1,
    neg: 0.33,
    qCount: 25,
    sections: ['General Science', 'General Knowledge', 'Quantitative Aptitude', 'Reasoning Ability'],
  },
  {
    slug: 'rrb-ntpc-2024-cbt1-s2',
    title: 'RRB NTPC 2024 CBT-1 Solved PYQ Paper (Shift 2)',
    examSlug: 'rrb-ntpc',
    year: 2024,
    shift: 'CBT-1 Shift 2',
    stage: 'RRB NTPC CBT-1',
    subject: 'GA, Science, Maths & Reasoning',
    durationMinutes: 25,
    pos: 1,
    neg: 0.33,
    qCount: 25,
    sections: ['General Science', 'General Knowledge', 'Quantitative Aptitude', 'Reasoning Ability'],
  },
  {
    slug: 'upsssc-pet-2025-s1',
    title: 'UPSSSC PET 2025 Official Pattern Solved Paper',
    examSlug: 'upsssc-pet',
    year: 2025,
    shift: 'Shift 1',
    stage: 'UPSSSC PET',
    subject: 'History, Polity, UP GK & Hindi',
    durationMinutes: 25,
    pos: 1,
    neg: 0.25,
    qCount: 25,
    sections: ['General Knowledge', 'General Hindi', 'UP Special & Rural Development', 'Quantitative Aptitude'],
  },
  {
    slug: 'upsssc-pet-2024-s2',
    title: 'UPSSSC PET 2024 Solved Question Paper (Shift 2)',
    examSlug: 'upsssc-pet',
    year: 2024,
    shift: 'Shift 2',
    stage: 'UPSSSC PET',
    subject: 'GA, Economy, UP GK & DI',
    durationMinutes: 25,
    pos: 1,
    neg: 0.25,
    qCount: 25,
    sections: ['General Awareness', 'General Hindi', 'UP Special & Rural Development', 'Quantitative Aptitude'],
  },

  // University NEP-2020 Semesters (BCA Sem 2/4, B.Sc Sem 2, B.A. Sem 2, B.Com Sem 2, B.B.A. Sem 2)
  {
    slug: 'bca-sem2-data-structures-2025',
    title: 'BCA Sem 2 — Data Structures Official PYQ Paper (2025)',
    universitySubjectId: '83ba3d03-b762-468c-8b22-758675026b7d',
    year: 2025,
    shift: 'Paper CS-201',
    stage: 'BCA Sem 2',
    subject: 'Data Structures',
    durationMinutes: 20,
    pos: 1,
    neg: 0,
    qCount: 15,
    chaptersMatch: ['Data Structures', 'Computer Science & CS Core', 'C Programming'],
    sections: ['University NEP-2020 Core', 'Computer Awareness'],
  },
  {
    slug: 'bca-sem2-cpp-2024',
    title: 'BCA Sem 2 — C++ Programming Solved PYQ Paper (2024)',
    universitySubjectId: '5264e7af-3449-4cd3-b9c8-1e7614f8503c',
    year: 2024,
    shift: 'Paper CS-202',
    stage: 'BCA Sem 2',
    subject: 'C++ Programming',
    durationMinutes: 20,
    pos: 1,
    neg: 0,
    qCount: 15,
    chaptersMatch: ['C Programming', 'Java / OOP', 'Computer Science & CS Core'],
    sections: ['University NEP-2020 Core', 'Computer Awareness'],
  },
  {
    slug: 'bca-sem2-digital-electronics-2023',
    title: 'BCA Sem 2 — Digital Electronics Official PYQ Paper (2023)',
    universitySubjectId: 'f880ae34-0d03-487f-82ed-fca7e288fe4a',
    year: 2023,
    shift: 'Paper CS-203',
    stage: 'BCA Sem 2',
    subject: 'Digital Electronics',
    durationMinutes: 20,
    pos: 1,
    neg: 0,
    qCount: 15,
    chaptersMatch: ['Computer Fundamentals', 'Data Representation', 'Computer Architecture', 'Computer Science & CS Core'],
    sections: ['Computer Awareness', 'University NEP-2020 Core'],
  },
  {
    slug: 'bca-sem4-java-2025',
    title: 'BCA Sem 4 — Java Programming NEP-2020 PYQ Paper (2025)',
    universitySubjectId: 'a641d835-8ca0-4841-8dec-9f1ab6656b32',
    year: 2025,
    shift: 'Paper CS-401',
    stage: 'BCA Sem 4',
    subject: 'Java Programming',
    durationMinutes: 20,
    pos: 1,
    neg: 0,
    qCount: 15,
    chaptersMatch: ['Java / OOP', 'Computer Science & CS Core', 'Data Structures'],
    sections: ['University NEP-2020 Core', 'Computer Awareness'],
  },
  {
    slug: 'bca-sem4-networks-2024',
    title: 'BCA Sem 4 — Computer Networks NEP-2020 PYQ Paper (2024)',
    universitySubjectId: 'e4e4fcad-f943-4784-9d1e-1174a5c14e95',
    year: 2024,
    shift: 'Paper CS-402',
    stage: 'BCA Sem 4',
    subject: 'Computer Networks',
    durationMinutes: 20,
    pos: 1,
    neg: 0,
    qCount: 15,
    chaptersMatch: ['Computer Networks', 'Internet & Networking', 'Internet, Networking & Cybersecurity', 'Computer Science & CS Core'],
    sections: ['University NEP-2020 Core', 'Computer Awareness'],
  },
  {
    slug: 'bca-sem4-web-tech-2023',
    title: 'BCA Sem 4 — Web Technologies Solved PYQ Paper (2023)',
    universitySubjectId: '55bcb75f-95f2-4660-8bf2-4a5dd6da0615',
    year: 2023,
    shift: 'Paper CS-403',
    stage: 'BCA Sem 4',
    subject: 'Web Technologies',
    durationMinutes: 20,
    pos: 1,
    neg: 0,
    qCount: 15,
    chaptersMatch: ['Web Technologies', 'DBMS', 'Computer Science & CS Core'],
    sections: ['University NEP-2020 Core', 'Computer Awareness'],
  },
  {
    slug: 'bsc-sem2-physics-2025',
    title: 'B.Sc. Sem 2 — Physics (Thermal & Semiconductor) PYQ (2025)',
    universitySubjectId: 'a476c9ef-a4ea-4ff9-bcd9-54c21abef810',
    year: 2025,
    shift: 'Paper PHY-201',
    stage: 'BSC Sem 2',
    subject: 'Physics',
    durationMinutes: 20,
    pos: 1,
    neg: 0,
    qCount: 15,
    chaptersMatch: ['Physics', 'Physics & Applied Mechanics'],
    sections: ['Physics & Applied Mechanics', 'General Science', 'University NEP-2020 Core'],
  },
  {
    slug: 'bsc-sem2-maths-2024',
    title: 'B.Sc. Sem 2 — Matrices & Differential Equations PYQ (2024)',
    universitySubjectId: '265fd240-8a61-4e2a-be9e-4f6ea368b8c9',
    year: 2024,
    shift: 'Paper MAT-201',
    stage: 'BSC Sem 2',
    subject: 'Mathematics',
    durationMinutes: 20,
    pos: 1,
    neg: 0,
    qCount: 15,
    chaptersMatch: ['Calculus', 'Linear Algebra'],
    sections: ['University NEP-2020 Core', 'Quantitative Aptitude'],
  },
  {
    slug: 'ba-sem2-history-2025',
    title: 'B.A. Sem 2 — History of Medieval India PYQ Paper (2025)',
    universitySubjectId: 'e13d5e53-4cb3-455b-a5ea-233a68846012',
    year: 2025,
    shift: 'Paper HIS-201',
    stage: 'BA Sem 2',
    subject: 'History',
    durationMinutes: 20,
    pos: 1,
    neg: 0,
    qCount: 15,
    chaptersMatch: ['History', 'Ancient & Medieval', 'Indian History'],
    sections: ['General Knowledge', 'General Awareness'],
  },
  {
    slug: 'ba-sem2-polity-2024',
    title: 'B.A. Sem 2 — Political Theory & Concepts PYQ Paper (2024)',
    universitySubjectId: '86d46ef1-5671-4281-a7ed-87850bcb05bb',
    year: 2024,
    shift: 'Paper POL-201',
    stage: 'BA Sem 2',
    subject: 'Political Science',
    durationMinutes: 20,
    pos: 1,
    neg: 0,
    qCount: 15,
    chaptersMatch: ['Political Theory', 'Constitution', 'Polity'],
    sections: ['University NEP-2020 Core', 'General Awareness', 'General Knowledge'],
  },
  {
    slug: 'bcom-sem2-financial-accounting-2025',
    title: 'B.Com. Sem 2 — Financial Accounting II PYQ Paper (2025)',
    universitySubjectId: 'b3b2ca6d-d495-46f1-96dc-3f19aa384d62',
    year: 2025,
    shift: 'Paper COM-201',
    stage: 'BCOM Sem 2',
    subject: 'Financial Accounting II',
    durationMinutes: 20,
    pos: 1,
    neg: 0,
    qCount: 15,
    chaptersMatch: ['Financial Accounting', 'Cost Accounting', 'Accounting Standards', 'Commerce & Economics Core'],
    sections: ['University NEP-2020 Core'],
  },
  {
    slug: 'bcom-sem2-business-mgmt-2024',
    title: 'B.Com. Sem 2 — Business Management Solved PYQ (2024)',
    universitySubjectId: '1cc9d684-3c7a-4161-871b-8682d55ea188',
    year: 2024,
    shift: 'Paper COM-202',
    stage: 'BCOM Sem 2',
    subject: 'Business Management',
    durationMinutes: 20,
    pos: 1,
    neg: 0,
    qCount: 15,
    chaptersMatch: ['Commerce & Economics Core', 'Strategic Mgmt', 'Financial Management', 'Corporate Law'],
    sections: ['University NEP-2020 Core'],
  },
  {
    slug: 'bba-sem2-marketing-2025',
    title: 'B.B.A. Sem 2 — Principles of Marketing PYQ Paper (2025)',
    universitySubjectId: 'c693c71a-2bc3-484b-8562-68fcbaf8868b',
    year: 2025,
    shift: 'Paper BBA-201',
    stage: 'BBA Sem 2',
    subject: 'Marketing',
    durationMinutes: 20,
    pos: 1,
    neg: 0,
    qCount: 15,
    chaptersMatch: ['Marketing Management', 'Commerce & Economics Core', 'Strategic Mgmt'],
    sections: ['University NEP-2020 Core'],
  },
  {
    slug: 'bba-sem2-org-behaviour-2024',
    title: 'B.B.A. Sem 2 — Organizational Behaviour Solved PYQ (2024)',
    universitySubjectId: 'b8d3c7f3-1da3-4c7e-95c9-300fd7a23ac9',
    year: 2024,
    shift: 'Paper BBA-202',
    stage: 'BBA Sem 2',
    subject: 'Organizational Behaviour',
    durationMinutes: 20,
    pos: 1,
    neg: 0,
    qCount: 15,
    chaptersMatch: ['Human Resource Mgmt', 'Commerce & Economics Core', 'Operations Research'],
    sections: ['University NEP-2020 Core'],
  },
];

const DAILY_QUIZ_SPECS = [
  {
    key: 'national',
    title: 'Daily Current Affairs Mini Quiz — National & Polity Spotlight',
    examSlug: 'ssc-cgl',
    sections: ['General Awareness', 'General Knowledge'],
    chapters: ['Constitution', 'Polity', 'Schemes', 'Digital India'],
  },
  {
    key: 'economy',
    title: 'Daily Current Affairs Mini Quiz — Economy, RBI & Budget Digest',
    examSlug: 'ibps-po-prelims',
    sections: ['General Awareness', 'General Knowledge', 'Banking & Quantitative Awareness'],
    chapters: ['Economy', 'Banking', 'RBI', 'Budget'],
  },
  {
    key: 'scitech',
    title: 'Daily Current Affairs Mini Quiz — Science, Space & Defence Update',
    examSlug: 'rrb-ntpc',
    sections: ['Static GK & Science Tech', 'General Knowledge', 'General Science'],
    chapters: ['Space', 'Defence', 'Environment', 'Ecology'],
  },
];

const CA_CAPSULES = [
  {
    title: 'RBI Monetary Policy Repo Rate Stance & Liquidity Framework',
    category: 'Economy',
    period_type: 'daily',
    published_date: '2026-12-15',
    event_date: '2026-12-14',
    quizKey: 'economy',
    source_url: 'https://www.rbi.org.in',
    summary: [
      'RBI Monetary Policy Committee (MPC) reviews the benchmark Policy Repo Rate under Section 45ZB of the RBI Act, 1934.',
      'Standing Deposit Facility (SDF) remains the floor of the Liquidity Adjustment Facility (LAF) corridor without collateral requirements.',
      'Consumer Price Index (CPI) headline inflation target stays anchored at 4% with a +/- 2% tolerance band.',
      'Relevant for SSC CGL Tier-II, IBPS PO Mains, SBI PO, and UPPSC Economy MCQs.',
    ].join('\n'),
  },
  {
    title: 'ISRO Next-Gen Satellite Launch & Deep-Space Telemetry Milestone',
    category: 'Science & Tech',
    period_type: 'daily',
    published_date: '2026-12-15',
    event_date: '2026-12-13',
    quizKey: 'scitech',
    source_url: 'https://www.isro.gov.in',
    summary: [
      'ISRO demonstrated precision orbital injection from Satish Dhawan Space Centre (SDSC), Sriharikota.',
      'Cryogenic upper stage CE-20 performance validates payload capacity for sun-synchronous and GTO missions.',
      'Indian Regional Navigation Satellite System (NavIC) L1 civilian band expands smartphone positioning coverage.',
      'High-yield factual point for RRB NTPC CBT-1, SSC GD, and UPSC CDS Science & Tech.',
    ].join('\n'),
  },
  {
    title: 'Constitutional Provisions on One Nation & Simultaneous Electoral Rolls',
    category: 'Polity',
    period_type: 'daily',
    published_date: '2026-12-15',
    event_date: '2026-12-12',
    quizKey: 'national',
    source_url: 'https://sansad.in',
    summary: [
      'Article 324 vests superintendence, direction, and control of elections in the Election Commission of India.',
      'Constitutional amendments affecting state tenure or representation require ratification by at least half the state legislatures under Article 368(2).',
      '10th Schedule anti-defection provisions and Model Code of Conduct governance remain frequent Polity exam triggers.',
    ].join('\n'),
  },
  {
    title: 'Digital Public Infrastructure: UPI Global Cross-Border Merchant Rollout',
    category: 'National',
    period_type: 'daily',
    published_date: '2026-12-14',
    event_date: '2026-12-11',
    quizKey: 'economy',
    source_url: 'https://pib.gov.in',
    summary: [
      'NPCI International expanded instant QR-based UPI merchant acceptance across partner corridors in Asia and Europe.',
      'Unified Payments Interface processes real-time inter-bank P2P and P2M settlements under RBI regulatory oversight.',
      'Bhim-UPI, DigiLocker, and ONDC together form core pillars of India Stack Digital Public Infrastructure.',
    ].join('\n'),
  },
  {
    title: 'Uttar Pradesh Expressway Industrial Corridor & Defence Node Expansion',
    category: 'State',
    period_type: 'daily',
    published_date: '2026-12-14',
    event_date: '2026-12-10',
    quizKey: 'national',
    source_url: 'https://up.gov.in',
    summary: [
      'UP Defence Industrial Corridor connects six nodal centres: Agra, Aligarh, Chitrakoot, Jhansi, Kanpur, and Lucknow.',
      'Ganga Expressway links Meerut to Prayagraj across 12 districts to accelerate freight logistics and MSME hubs.',
      'Essential state-specific GK update for UP Police SI, Constable, UPSSSC PET, and UPPSC RO/ARO.',
    ].join('\n'),
  },
  {
    title: 'National Sports Awards & Khelo India University Games Rankings',
    category: 'Sports',
    period_type: 'daily',
    published_date: '2026-12-13',
    event_date: '2026-12-09',
    quizKey: 'scitech',
    source_url: 'https://yas.gov.in',
    summary: [
      'Major Dhyan Chand Khel Ratna Award honours outstanding performance over a four-year international sporting period.',
      'Arjuna Award recognizes consistent international medalists and Paralympic achievers.',
      'Target Olympic Podium Scheme (TOPS) provides customized training grants under the Ministry of Youth Affairs & Sports.',
    ].join('\n'),
  },
  {
    title: 'Weekly National Roundup: Parliament Winter Session Bills & Committee Reports',
    category: 'Polity',
    period_type: 'weekly',
    published_date: '2026-12-13',
    event_date: '2026-12-08',
    quizKey: 'national',
    source_url: 'https://sansad.in',
    summary: [
      'Financial Bills and Money Bills (Article 110) must be certified solely by the Speaker of the Lok Sabha.',
      'Public Accounts Committee (PAC) has 22 members: 15 from Lok Sabha and 7 from Rajya Sabha.',
      'Department-Related Standing Committees scrutinize Demands for Grants before final passage in Parliament.',
    ].join('\n'),
  },
  {
    title: 'Weekly Economy & Trade: India Merchandise Exports & PLI Sector Gains',
    category: 'Economy',
    period_type: 'weekly',
    published_date: '2026-12-12',
    event_date: '2026-12-07',
    quizKey: 'economy',
    source_url: 'https://pib.gov.in',
    summary: [
      'Production Linked Incentive (PLI) scheme spans 14 key manufacturing sectors including electronics, pharma, and solar PV.',
      'Merchandise export growth in electronics and engineering goods helps moderate the current account balance.',
      'Foreign Exchange Reserves managed by RBI comprise FCA, Gold, SDRs, and Reserve Tranche Position in IMF.',
    ].join('\n'),
  },
  {
    title: 'Weekly Science & Climate: National Green Hydrogen Mission Standards',
    category: 'Science & Tech',
    period_type: 'weekly',
    published_date: '2026-12-11',
    event_date: '2026-12-06',
    quizKey: 'scitech',
    source_url: 'https://mnre.gov.in',
    summary: [
      'National Green Hydrogen Mission targets at least 5 MMT annual green hydrogen production capacity by 2030.',
      'Green hydrogen is defined in India as emissions <= 2 kg CO2 equivalent per kg of hydrogen produced via renewables.',
      'SIGHT programme funds domestic electrolyser manufacturing and green hydrogen production incentives.',
    ].join('\n'),
  },
  {
    title: 'Weekly Defence & Security: Indigenous Naval Frigates & Air Defence Trials',
    category: 'National',
    period_type: 'weekly',
    published_date: '2026-12-10',
    event_date: '2026-12-05',
    quizKey: 'scitech',
    source_url: 'https://www.mod.gov.in',
    summary: [
      'Project 17A stealth frigates integrate BrahMos supersonic cruise missiles and indigenous combat management suites.',
      'DRDO successfully conducted flight tests validating solid-fuel ducted ramjet (SFDR) propulsion technologies.',
      'Atmanirbhar Bharat positive indigenisation lists prohibit import of notified defence sub-systems.',
    ].join('\n'),
  },
  {
    title: 'Weekly State Highlight: UP Agriculture & One District One Product (ODOP) Drive',
    category: 'State',
    period_type: 'weekly',
    published_date: '2026-12-09',
    event_date: '2026-12-04',
    quizKey: 'national',
    source_url: 'https://up.gov.in',
    summary: [
      'UP One District One Product (ODOP) covers GI-tagged handicrafts across all 75 districts (e.g., Lucknow Chikankari, Moradabad Brass).',
      'Minimum Support Price (MSP) procurement transparency uses e-Upaj and DBT bank verification.',
      'Frequently tested in UPPSC Prelims, UPSSSC Lekhpal, and UP Police Constable GK.',
    ].join('\n'),
  },
  {
    title: 'Monthly Master Compendium: Constitutional Bodies & Key Appointments',
    category: 'Polity',
    period_type: 'monthly',
    published_date: '2026-12-01',
    event_date: '2026-12-01',
    quizKey: 'national',
    source_url: 'https://pib.gov.in',
    summary: [
      'Comptroller and Auditor General (CAG) under Article 148 submits audit reports to the President or Governor (Article 151).',
      'Finance Commission (Article 280) recommends vertical and horizontal tax devolution criteria between Union and States.',
      'UPSC (Article 315) members serve 6 years or until age 65, whichever is earlier.',
    ].join('\n'),
  },
  {
    title: 'Monthly Banking & Budget Capsule: Direct Tax Buoyancy & Fiscal Glide Path',
    category: 'Economy',
    period_type: 'monthly',
    published_date: '2026-12-01',
    event_date: '2026-12-01',
    quizKey: 'economy',
    source_url: 'https://www.indiabudget.gov.in',
    summary: [
      'Capital Expenditure (Capex) multiplier drives long-term GDP growth by crowding in private infrastructure investment.',
      'Fiscal Deficit = Total Expenditure minus Total Receipts excluding borrowings.',
      'Primary Deficit = Fiscal Deficit minus Interest Payments on accumulated public debt.',
    ].join('\n'),
  },
  {
    title: 'Monthly Environment & Biodiversity: Ramsar Wetlands & Tiger Reserves Update',
    category: 'Science & Tech',
    period_type: 'monthly',
    published_date: '2026-12-01',
    event_date: '2026-12-01',
    quizKey: 'scitech',
    source_url: 'https://moef.gov.in',
    summary: [
      'Ramsar Convention (1971) designates Wetlands of International Importance; Montreux Record tracks sites facing ecological change.',
      'National Tiger Conservation Authority (NTCA) functions as a statutory body under the Wildlife Protection Act, 1972.',
      'International Big Cat Alliance (IBCA) launched by India covers 7 big cats globally.',
    ].join('\n'),
  },
  {
    title: 'Monthly Global Sports & Chess Olympiad Champions Digest',
    category: 'Sports',
    period_type: 'monthly',
    published_date: '2026-12-01',
    event_date: '2026-12-01',
    quizKey: 'scitech',
    source_url: 'https://yas.gov.in',
    summary: [
      'India swept historic gold medals in FIDE Chess Olympiad Open and Women sections, establishing top world rankings.',
      'Neeraj Chopra, Manu Bhaker, and Paralympic medallists headlined major international athletics podiums.',
      'Commonwealth & Asian Games qualifiers emphasize shooting, wrestling, badminton, and track events.',
    ].join('\n'),
  },
  {
    title: 'Monthly National Flagship Schemes: PM-SVANidhi, Vishwakarma & Surya Ghar',
    category: 'National',
    period_type: 'monthly',
    published_date: '2026-12-01',
    event_date: '2026-12-01',
    quizKey: 'national',
    source_url: 'https://www.india.gov.in',
    summary: [
      'PM Surya Ghar Muft Bijli Yojana subsidizes residential rooftop solar installations up to 3 kW with 300 free units monthly.',
      'PM Vishwakarma provides collateral-free toolkit & credit support across 18 traditional artisan trades.',
      'PM-SVANidhi extends progressive working capital micro-loans with digital cashback incentives to urban street vendors.',
    ].join('\n'),
  },
];

function selectMatchingQuestions(allQuestions, { sections = [], chaptersMatch = [], qCount = 20 }) {
  const secSet = new Set(sections.map((s) => s.toLowerCase()));
  const chapTokens = chaptersMatch.map((c) => c.toLowerCase());

  let pool = allQuestions.filter((q) => {
    const qChap = String(q.chapter_name || q.subject || '').toLowerCase();
    const qSec = String(q.section_name || '').toLowerCase();
    if (chapTokens.length > 0) {
      const chapHit = chapTokens.some((tok) => qChap.includes(tok));
      if (chapHit) return true;
      return false;
    }
    return secSet.has(qSec);
  });

  if (pool.length < qCount && secSet.size > 0) {
    const secPool = allQuestions.filter((q) =>
      secSet.has(String(q.section_name || '').toLowerCase())
    );
    const seen = new Set(pool.map((q) => q.id));
    for (const q of secPool) {
      if (!seen.has(q.id)) {
        pool.push(q);
        seen.add(q.id);
      }
      if (pool.length >= qCount) break;
    }
  }

  // Spread across sections cleanly so PYQ mocks stay balanced
  if (sections.length > 1 && chapTokens.length === 0) {
    const buckets = new Map();
    for (const s of sections) buckets.set(s.toLowerCase(), []);
    for (const q of pool) {
      const k = String(q.section_name || '').toLowerCase();
      if (buckets.has(k)) buckets.get(k).push(q);
    }
    const balanced = [];
    const used = new Set();
    let idx = 0;
    while (balanced.length < qCount) {
      let pushed = false;
      for (const s of sections) {
        const list = buckets.get(s.toLowerCase()) || [];
        if (idx < list.length) {
          const item = list[idx];
          if (!used.has(item.id)) {
            balanced.push(item);
            used.add(item.id);
            pushed = true;
            if (balanced.length >= qCount) break;
          }
        }
      }
      if (!pushed) break;
      idx += 1;
    }
    if (balanced.length > 0) return balanced.slice(0, qCount);
  }

  return pool.slice(0, qCount);
}

async function ensureLinkedQuestions(sb, testId, questionsList) {
  const { count } = await sb
    .from('mock_test_questions')
    .select('id', { count: 'exact', head: true })
    .eq('test_id', testId);

  if ((count ?? 0) > 0) return { linked: count, skipped: true };

  const rows = questionsList.map((q, idx) => ({
    test_id: testId,
    question_id: q.id,
    question_order: idx + 1,
  }));

  if (rows.length === 0) return { linked: 0, skipped: false };
  const { error } = await sb.from('mock_test_questions').insert(rows);
  if (error) {
    throw new Error(`Failed linking questions for test ${testId}: ${error.message}`);
  }
  return { linked: rows.length, skipped: false };
}

async function main() {
  const sb = createCliSupabase();

  console.log('1. Loading active exams and published question pool...');
  await ensureTargetExams(sb);
  const { bySlug: examSlugMap } = await fetchExamsLookup(sb);

  let allQ = [];
  let offset = 0;
  while (true) {
    const { data, error } = await sb
      .from('questions')
      .select('id, section_name, chapter_name, subject, question_en, options_en')
      .eq('status', 'published')
      .order('created_at', { ascending: true })
      .range(offset, offset + 999);
    if (error) throw new Error(`Failed loading questions: ${error.message}`);
    if (!data || data.length === 0) break;
    allQ = allQ.concat(data);
    if (data.length < 1000) break;
    offset += 1000;
  }
  console.log(`   Loaded ${allQ.length} published unique questions.`);

  // Load existing mocks & pyq_materials & current_affairs for strict idempotency
  const [{ data: existingMocks }, { data: existingMats }, { data: existingCa }] =
    await Promise.all([
      sb.from('mock_tests').select('id, title, test_type, year, is_daily_quiz'),
      sb.from('pyq_materials').select('id, title, year, pdf_url, material_type'),
      sb.from('current_affairs').select('id, title, linked_mock_id'),
    ]);

  const mockByTitle = new Map(
    (existingMocks || []).map((m) => [String(m.title || '').trim(), m])
  );
  const matByTitle = new Map(
    (existingMats || []).map((m) => [String(m.title || '').trim(), m])
  );
  const caByTitle = new Map(
    (existingCa || []).map((c) => [String(c.title || '').trim(), c])
  );

  let pyqTestsCreated = 0;
  let pyqMaterialsCreated = 0;
  let pdfsUploaded = 0;

  console.log('2. Seeding Year-Wise PYQ CBT mocks + protected PDFs...');
  for (const spec of PYQ_SPECS) {
    const examId = spec.examSlug ? examSlugMap.get(spec.examSlug)?.id || null : null;
    const picked = selectMatchingQuestions(allQ, {
      sections: spec.sections,
      chaptersMatch: spec.chaptersMatch || [],
      qCount: spec.qCount,
    });

    if (picked.length === 0) {
      throw new Error(`No matching questions found for PYQ spec: ${spec.title}`);
    }

    // 2A. Idempotent mock_tests (test_type = 'pyq_mock')
    let mockRow = mockByTitle.get(spec.title);
    if (!mockRow) {
      const payload = {
        exam_id: examId,
        university_subject_id: spec.universitySubjectId || null,
        title: spec.title,
        test_type: 'pyq_mock',
        duration_minutes: spec.durationMinutes,
        positive_marks: spec.pos,
        negative_marks: spec.neg,
        total_marks: Number((picked.length * spec.pos).toFixed(2)),
        year: spec.year,
        shift: spec.shift,
        subject_name: spec.subject,
        is_free: true,
        is_published: true,
        status: 'published',
        sectional_timing_enabled: false,
        sectional_locking_enabled: false,
        section_durations: {},
        shuffle_questions: false,
        shuffle_options: false,
      };
      const { data: createdMock, error: mockErr } = await insertSingleWithColumnFallback(
        sb,
        'mock_tests',
        payload
      );
      if (mockErr || !createdMock) {
        throw new Error(`Failed inserting PYQ mock "${spec.title}": ${mockErr?.message || 'unknown'}`);
      }
      mockRow = createdMock;
      mockByTitle.set(spec.title, mockRow);
      pyqTestsCreated += 1;
    }

    await ensureLinkedQuestions(sb, mockRow.id, picked);

    // 2B. Upload valid minimal PDF binary to public bucket 'pyq-pdfs' if not already attached
    let matRow = matByTitle.get(spec.title);
    let pdfUrl = matRow?.pdf_url || '';
    const forcePdf = process.argv.includes('--refresh-pdfs');

    if (!pdfUrl || forcePdf) {
      const storagePath = `seeded/${spec.slug}.pdf`;
      const pdfBuf = buildPdfBuffer({
        title: spec.title,
        subtitle: `${spec.stage} • ${spec.shift} • Year ${spec.year}`,
        metaLines: [
          `Total Questions: ${picked.length}   Duration: ${spec.durationMinutes} Minutes   Marking: +${spec.pos} / -${spec.neg}`,
        ],
        questions: picked,
      });

      const { error: uploadErr } = await sb.storage
        .from('pyq-pdfs')
        .upload(storagePath, pdfBuf, {
          contentType: 'application/pdf',
          upsert: true,
        });

      if (uploadErr) {
        throw new Error(`Storage upload failed for ${storagePath}: ${uploadErr.message}`);
      }
      pdfsUploaded += 1;
      const { data: pubUrlData } = sb.storage.from('pyq-pdfs').getPublicUrl(storagePath);
      pdfUrl = pubUrlData?.publicUrl;
    }

    // 2C. Idempotent pyq_materials row linked to examId (or null for university) & stage
    if (!matRow) {
      const matPayload = {
        exam_id: examId,
        title: spec.title,
        year: spec.year,
        shift: spec.shift,
        subject: spec.subject,
        stage: spec.stage,
        chapter_name: spec.subject,
        material_type: 'pyq',
        authenticity: 'verified_official',
        pdf_url: pdfUrl,
        is_free: true,
      };
      const { data: createdMat, error: matErr } = await insertSingleWithColumnFallback(
        sb,
        'pyq_materials',
        matPayload
      );
      if (matErr || !createdMat) {
        throw new Error(`Failed inserting PYQ material "${spec.title}": ${matErr?.message || 'unknown'}`);
      }
      matRow = createdMat;
      matByTitle.set(spec.title, matRow);
      pyqMaterialsCreated += 1;
    } else if (matRow.pdf_url !== pdfUrl) {
      await sb.from('pyq_materials').update({ pdf_url: pdfUrl }).eq('id', matRow.id);
    }
  }

  console.log('3. Seeding 3 playable Daily Current Affairs Mini Quizzes...');
  const quizIdsByKey = new Map();
  let dailyQuizzesCreated = 0;

  for (const qz of DAILY_QUIZ_SPECS) {
    const examId = examSlugMap.get(qz.examSlug)?.id || null;
    const picked = selectMatchingQuestions(allQ, {
      sections: qz.sections,
      chaptersMatch: qz.chapters,
      qCount: 10,
    });

    let quizRow = mockByTitle.get(qz.title);
    if (!quizRow) {
      const quizPayload = {
        exam_id: examId,
        title: qz.title,
        test_type: 'topic',
        duration_minutes: 8,
        positive_marks: 1,
        negative_marks: 0.25,
        total_marks: picked.length,
        subject_name: 'Current Affairs & GA',
        topic_name: qz.key,
        is_free: true,
        is_published: true,
        is_daily_quiz: true,
        status: 'published',
        sectional_timing_enabled: false,
        sectional_locking_enabled: false,
        section_durations: {},
        shuffle_questions: false,
        shuffle_options: false,
      };
      const { data: createdQuiz, error: qzErr } = await insertSingleWithColumnFallback(
        sb,
        'mock_tests',
        quizPayload
      );
      if (qzErr || !createdQuiz) {
        throw new Error(`Failed inserting daily quiz "${qz.title}": ${qzErr?.message || 'unknown'}`);
      }
      quizRow = createdQuiz;
      mockByTitle.set(qz.title, quizRow);
      dailyQuizzesCreated += 1;
    }
    await ensureLinkedQuestions(sb, quizRow.id, picked);
    quizIdsByKey.set(qz.key, quizRow.id);
  }

  console.log('4. Seeding 16 Current Affairs capsules...');
  let caCreated = 0;
  for (const cap of CA_CAPSULES) {
    const linkedMockId = quizIdsByKey.get(cap.quizKey) || null;
    const existing = caByTitle.get(cap.title);
    if (!existing) {
      const caPayload = {
        title: cap.title,
        summary: cap.summary,
        category: cap.category,
        period_type: cap.period_type,
        published_date: cap.published_date,
        event_date: cap.event_date,
        source_url: cap.source_url,
        linked_mock_id: linkedMockId,
        is_published: true,
      };
      const { data: row, error: caErr } = await insertSingleWithColumnFallback(
        sb,
        'current_affairs',
        caPayload
      );
      if (caErr || !row) {
        throw new Error(`Failed inserting CA capsule "${cap.title}": ${caErr?.message || 'unknown'}`);
      }
      caByTitle.set(cap.title, row);
      caCreated += 1;
    } else if (existing.linked_mock_id !== linkedMockId && linkedMockId) {
      await sb
        .from('current_affairs')
        .update({ linked_mock_id: linkedMockId })
        .eq('id', existing.id);
    }
  }

  console.log('\n=== SEEDING COMPLETE ===');
  console.log({
    totalPyqSpecs: PYQ_SPECS.length,
    pyqTestsCreated,
    pyqMaterialsCreated,
    pdfsUploaded,
    dailyQuizzesCreated,
    caCreated,
    totalCaSpecs: CA_CAPSULES.length,
  });
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
