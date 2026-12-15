#!/usr/bin/env node
import {
  createCliSupabase,
  insertRowsWithColumnFallback,
  insertSingleWithColumnFallback,
  normalizeTextKey,
  updateRowWithColumnFallback,
} from './supabase-cli.mjs';

const IS_DRY_RUN = process.argv.includes('--dry-run');

async function fetchAll(db, table, cols) {
  const out = [];
  let from = 0;
  while (true) {
    const { data, error } = await db.from(table).select(cols).range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    if (!data || data.length === 0) break;
    out.push(...data);
    if (data.length < 1000) break;
    from += 1000;
  }
  return out;
}

function textBlob(q) {
  return normalizeTextKey(`${q.section_name || ''} ${q.chapter_name || ''} ${q.topic_name || ''} ${q.question_en || ''}`);
}

function hasAnyKeyword(text, keywords) {
  return keywords.some((kw) => {
    const clean = kw.trim();
    if (clean.length <= 5) {
      const esc = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(?:^|[^a-z0-9])${esc}(?:[^a-z0-9]|$)`).test(text);
    }
    return text.includes(kw);
  });
}

function pickFromPool(pool, count, usedIds, preferSections = []) {
  const picked = [];
  const candidates = [];

  // Prioritize preferred exact sections first, in order
  for (const pref of preferSections) {
    for (const q of pool) {
      if (!usedIds.has(q.id) && !candidates.includes(q) && normalizeTextKey(q.section_name) === normalizeTextKey(pref)) {
        candidates.push(q);
      }
    }
  }
  for (const q of pool) {
    if (!usedIds.has(q.id) && !candidates.includes(q)) {
      candidates.push(q);
    }
  }

  for (const q of candidates) {
    if (picked.length >= count) break;
    usedIds.add(q.id);
    picked.push(q);
  }
  return picked;
}

// ------------------------------------------------------------
// 2026 COMPETITIVE EXAM CONFIGS + FULL / TIER-2 / PAPER-II SPECS
// ------------------------------------------------------------
const EXAM_2026_SPECS = [
  {
    slug: 'ssc-cgl',
    pattern: {
      questions: 100,
      marks: 200,
      duration_minutes: 60,
      positive_marks: 2,
      negative_marks: 0.5,
      negative_label: '-0.50',
      summary: 'Tier 1: 100 Qs / 200M (+2/-0.50, 60m) | Tier 2: 150 Qs / 450M (+3/-1)',
    },
    mocks: [
      {
        // Leave attempted 94a99889 untouched; update unattempted duplicate fa02bda1 -> Full Mock #2
        targetId: 'fa02bda1-6b93-4a3f-8a7c-6f1c90e57768',
        title: 'SSC CGL Tier-1 Full Mock #2 (100 Qs)',
        slotNumber: 2,
        duration: 60,
        pos: 2,
        neg: 0.5,
        cutoff: 140,
        quotas: [
          { count: 25, match: (q) => ['reasoning ability', 'general intelligence & reasoning'].includes(normalizeTextKey(q.section_name)), prefer: ['Reasoning Ability'] },
          { count: 25, match: (q) => ['general awareness', 'general knowledge', 'static gk & science tech', 'general science'].includes(normalizeTextKey(q.section_name)), prefer: ['General Knowledge', 'General Awareness'] },
          { count: 25, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 25, match: (q) => ['english comprehension', 'english language'].includes(normalizeTextKey(q.section_name)), prefer: ['English Comprehension'] },
        ],
      },
      {
        title: 'SSC CGL Tier-2 Paper I Full Mock #1 (150 Qs)',
        slotNumber: 3,
        duration: 135,
        pos: 3,
        neg: 1,
        cutoff: 310,
        quotas: [
          { count: 30, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 30, match: (q) => ['reasoning ability', 'general intelligence & reasoning'].includes(normalizeTextKey(q.section_name)), prefer: ['Reasoning Ability'] },
          { count: 45, match: (q) => ['english comprehension', 'english language'].includes(normalizeTextKey(q.section_name)), prefer: ['English Comprehension'] },
          { count: 25, match: (q) => ['general knowledge', 'general awareness', 'general economy', 'static gk & science tech'].includes(normalizeTextKey(q.section_name)), prefer: ['General Awareness', 'General Knowledge'] },
          { count: 20, match: (q) => ['computer awareness', 'computer knowledge', 'computer science'].includes(normalizeTextKey(q.section_name)), prefer: ['Computer Awareness', 'Computer Knowledge'] },
        ],
      },
    ],
  },
  {
    slug: 'ssc-chsl',
    pattern: {
      questions: 100,
      marks: 200,
      duration_minutes: 60,
      positive_marks: 2,
      negative_marks: 0.5,
      negative_label: '-0.50',
      summary: 'Tier 1: 100 Qs / 200M (+2/-0.50, 60m) | Tier 2: 135 Qs / 405M (+3/-1)',
    },
    mocks: [
      {
        targetId: '135ba011-1ec9-41e2-9361-5391d1d3c325',
        title: 'SSC CHSL Tier-1 Full Mock #1 (100 Qs)',
        slotNumber: 1,
        duration: 60,
        pos: 2,
        neg: 0.5,
        cutoff: 145,
        quotas: [
          { count: 25, match: (q) => ['reasoning ability', 'general intelligence & reasoning'].includes(normalizeTextKey(q.section_name)), prefer: ['Reasoning Ability'] },
          { count: 25, match: (q) => ['general awareness', 'general knowledge', 'static gk & science tech', 'general science'].includes(normalizeTextKey(q.section_name)), prefer: ['General Knowledge', 'General Awareness'] },
          { count: 25, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 25, match: (q) => ['english comprehension', 'english language'].includes(normalizeTextKey(q.section_name)), prefer: ['English Comprehension'] },
        ],
      },
      {
        title: 'SSC CHSL Tier-2 Full Mock #1 (135 Qs)',
        slotNumber: 2,
        duration: 135,
        pos: 3,
        neg: 1,
        cutoff: 280,
        quotas: [
          { count: 30, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 30, match: (q) => ['reasoning ability', 'general intelligence & reasoning'].includes(normalizeTextKey(q.section_name)), prefer: ['Reasoning Ability'] },
          { count: 40, match: (q) => ['english comprehension', 'english language'].includes(normalizeTextKey(q.section_name)), prefer: ['English Comprehension'] },
          { count: 20, match: (q) => ['general knowledge', 'general awareness', 'static gk & science tech'].includes(normalizeTextKey(q.section_name)), prefer: ['General Knowledge', 'General Awareness'] },
          { count: 15, match: (q) => ['computer awareness', 'computer knowledge'].includes(normalizeTextKey(q.section_name)), prefer: ['Computer Awareness', 'Computer Knowledge'] },
        ],
      },
    ],
  },
  {
    slug: 'ssc-gd',
    pattern: {
      questions: 80,
      marks: 160,
      duration_minutes: 60,
      positive_marks: 2,
      negative_marks: 0.25,
      negative_label: '-0.25',
      summary: '80 Qs (20x4) · 160 Marks · 60 Min · +2 / -0.25 Negative',
    },
    mocks: [
      {
        targetId: '4261f99d-e804-49ca-ba21-1569a3242b6b',
        title: 'SSC GD Constable 2026 Full Mock #1 (80 Qs)',
        slotNumber: 1,
        duration: 60,
        pos: 2,
        neg: 0.25,
        cutoff: 112,
        quotas: [
          { count: 20, match: (q) => normalizeTextKey(q.section_name) === 'reasoning ability', prefer: ['Reasoning Ability'] },
          { count: 20, match: (q) => ['general knowledge', 'static gk & science tech'].includes(normalizeTextKey(q.section_name)), prefer: ['General Knowledge'] },
          { count: 20, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 20, match: (q) => ['english language', 'english comprehension', 'general hindi'].includes(normalizeTextKey(q.section_name)), prefer: ['English Comprehension', 'English Language'] },
        ],
      },
    ],
  },
  {
    slug: 'ssc-cpo',
    pattern: {
      questions: 100,
      marks: 100,
      duration_minutes: 60,
      positive_marks: 1,
      negative_marks: 0.25,
      negative_label: '-0.25',
      summary: 'Paper I: 100 Qs / 100M (+1/-0.25, 60m) | Paper II: 160 Qs / 320M (+2/-0.50)',
    },
    mocks: [
      {
        targetId: '9fe06117-99e1-4f98-8111-e9766903a3d8',
        title: 'SSC CPO Paper-I Full Mock #1 (100 Qs)',
        slotNumber: 1,
        duration: 60,
        pos: 1,
        neg: 0.25,
        cutoff: 68,
        quotas: [
          { count: 25, match: (q) => ['reasoning ability', 'general intelligence & reasoning'].includes(normalizeTextKey(q.section_name)), prefer: ['Reasoning Ability'] },
          { count: 25, match: (q) => ['general knowledge', 'general awareness'].includes(normalizeTextKey(q.section_name)), prefer: ['General Knowledge', 'General Awareness'] },
          { count: 25, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 25, match: (q) => ['english comprehension', 'english language'].includes(normalizeTextKey(q.section_name)), prefer: ['English Comprehension'] },
        ],
      },
      {
        title: 'SSC CPO Paper-II Revised 2026 Full Mock #1 (160 Qs)',
        slotNumber: 2,
        duration: 120,
        pos: 2,
        neg: 0.5,
        cutoff: 215,
        quotas: [
          { count: 20, match: (q) => ['reasoning ability', 'general intelligence & reasoning'].includes(normalizeTextKey(q.section_name)), prefer: ['Reasoning Ability'] },
          { count: 20, match: (q) => ['general knowledge', 'general awareness'].includes(normalizeTextKey(q.section_name)), prefer: ['General Awareness', 'General Knowledge'] },
          { count: 20, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 100, match: (q) => ['english comprehension', 'english language'].includes(normalizeTextKey(q.section_name)), prefer: ['English Comprehension', 'English Language'] },
        ],
      },
    ],
  },
  {
    slug: 'up-police-si',
    pattern: {
      questions: 160,
      marks: 400,
      duration_minutes: 120,
      positive_marks: 2.5,
      negative_marks: 0,
      negative_label: '0 Negative',
      summary: '160 Qs (40x4: Hindi, Moolvidhi/BNS/GK, Quant, Reasoning) · 400M · 120 Min · +2.5 / 0 Neg',
    },
    mocks: [
      {
        targetId: 'c43063f5-e8ea-43fe-9014-0603f83f01b4',
        title: 'UP Police SI / Daroga 2026 Full Mock #1 (160 Qs)',
        slotNumber: 1,
        duration: 120,
        pos: 2.5,
        neg: 0,
        cutoff: 275,
        quotas: [
          { count: 40, match: (q) => normalizeTextKey(q.section_name) === 'general hindi', prefer: ['General Hindi'] },
          { count: 40, match: (q) => ['moolvidhi & law', 'general awareness', 'general knowledge', 'up special & rural development', 'computer awareness'].includes(normalizeTextKey(q.section_name)), prefer: ['Moolvidhi & Law', 'General Awareness', 'General Knowledge'] },
          { count: 40, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 40, match: (q) => normalizeTextKey(q.section_name) === 'reasoning ability', prefer: ['Reasoning Ability'] },
        ],
      },
    ],
  },
  {
    slug: 'up-police',
    pattern: {
      questions: 150,
      marks: 300,
      duration_minutes: 120,
      positive_marks: 2,
      negative_marks: 0.5,
      negative_label: '-0.50',
      summary: '150 Qs · 300 Marks · 120 Min · +2 / -0.50 Negative',
    },
    mocks: [
      {
        // 0c968121 has attempts so preserve it untouched and put true 150-Q 2026 Full Mock at slot 1
        title: 'UP Police Constable 2026 Full Mock #1 (150 Qs)',
        slotNumber: 1,
        duration: 120,
        pos: 2,
        neg: 0.5,
        cutoff: 210,
        quotas: [
          { count: 38, match: (q) => ['general knowledge', 'general awareness', 'up special & rural development', 'moolvidhi & law', 'general science', 'static gk & science tech'].includes(normalizeTextKey(q.section_name)), prefer: ['General Knowledge', 'General Awareness', 'UP Special & Rural Development', 'Moolvidhi & Law'] },
          { count: 37, match: (q) => normalizeTextKey(q.section_name) === 'general hindi', prefer: ['General Hindi'] },
          { count: 38, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 37, match: (q) => ['reasoning ability', 'general intelligence & reasoning'].includes(normalizeTextKey(q.section_name)), prefer: ['Reasoning Ability'] },
        ],
      },
    ],
  },
  {
    slug: 'rrb-ntpc',
    pattern: {
      questions: 100,
      marks: 100,
      duration_minutes: 90,
      positive_marks: 1,
      negative_marks: 0.33,
      negative_label: '-1/3',
      summary: '100 Qs · 100 Marks · 90 Min · +1 / -1/3 Negative',
    },
    mocks: [
      {
        targetId: '691a05a7-7913-4398-90bc-afd35748539b',
        title: 'RRB NTPC CBT-1 Full Mock #1 (100 Qs)',
        slotNumber: 1,
        duration: 90,
        pos: 1,
        neg: 0.33,
        cutoff: 72,
        quotas: [
          { count: 30, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 30, match: (q) => ['reasoning ability', 'general intelligence & reasoning'].includes(normalizeTextKey(q.section_name)), prefer: ['Reasoning Ability'] },
          { count: 40, match: (q) => ['general knowledge', 'general awareness', 'general science', 'static gk & science tech', 'computer awareness'].includes(normalizeTextKey(q.section_name)), prefer: ['General Knowledge', 'General Science', 'General Awareness'] },
        ],
      },
      {
        targetId: 'dbe40430-6ca5-43b2-9650-bfa567f6f01c',
        title: 'RRB NTPC CBT-1 Full Mock #2 (100 Qs)',
        slotNumber: 2,
        duration: 90,
        pos: 1,
        neg: 0.33,
        cutoff: 72,
        quotas: [
          { count: 30, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 30, match: (q) => ['reasoning ability', 'general intelligence & reasoning'].includes(normalizeTextKey(q.section_name)), prefer: ['Reasoning Ability'] },
          { count: 40, match: (q) => ['general knowledge', 'general awareness', 'general science', 'static gk & science tech', 'computer awareness'].includes(normalizeTextKey(q.section_name)), prefer: ['General Science', 'General Awareness', 'General Knowledge'] },
        ],
      },
    ],
  },
  {
    slug: 'rrb-group-d',
    pattern: {
      questions: 100,
      marks: 100,
      duration_minutes: 90,
      positive_marks: 1,
      negative_marks: 0.33,
      negative_label: '-1/3',
      summary: '100 Qs (25 Sci, 25 Math, 30 Reason, 20 GA/CA) · 100M · 90 Min · +1 / -1/3 Neg',
    },
    mocks: [
      {
        targetId: '6811a7dd-8a1e-46e2-84d4-dc808342a666',
        title: 'RRB Group D 2026 Full Mock #1 (100 Qs)',
        slotNumber: 1,
        duration: 90,
        pos: 1,
        neg: 0.33,
        cutoff: 66,
        quotas: [
          { count: 25, match: (q) => normalizeTextKey(q.section_name) === 'general science', prefer: ['General Science'] },
          { count: 25, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 30, match: (q) => normalizeTextKey(q.section_name) === 'reasoning ability', prefer: ['Reasoning Ability'] },
          { count: 20, match: (q) => ['general knowledge', 'static gk & science tech'].includes(normalizeTextKey(q.section_name)), prefer: ['Static GK & Science Tech', 'General Knowledge'] },
        ],
      },
    ],
  },
  {
    slug: 'ibps-po-prelims',
    pattern: {
      questions: 100,
      marks: 100,
      duration_minutes: 60,
      positive_marks: 1,
      negative_marks: 0.25,
      negative_label: '-0.25',
      summary: '100 Qs (30 Eng, 35 Quant, 35 Reason) · 100M · 60 Min (20m/section) · +1 / -0.25',
    },
    mocks: [
      {
        targetId: 'a18c24a6-070b-4abe-a77a-15b4eca67217',
        title: 'IBPS PO Prelims 2026 Full Mock #1 (100 Qs)',
        slotNumber: 1,
        duration: 60,
        pos: 1,
        neg: 0.25,
        cutoff: 58,
        sectionalTiming: true,
        sectionalLocking: true,
        sectionDurations: {
          'English Comprehension': 20,
          'Quantitative Aptitude': 20,
          'Reasoning Ability': 20,
        },
        quotas: [
          { count: 30, match: (q) => normalizeTextKey(q.section_name) === 'english comprehension', prefer: ['English Comprehension'] },
          { count: 35, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 35, match: (q) => normalizeTextKey(q.section_name) === 'reasoning ability', prefer: ['Reasoning Ability'] },
        ],
      },
    ],
  },
  {
    slug: 'sbi-po-prelims',
    pattern: {
      questions: 100,
      marks: 100,
      duration_minutes: 60,
      positive_marks: 1,
      negative_marks: 0.25,
      negative_label: '-0.25',
      summary: '100 Qs (30 Eng, 35 Quant, 35 Reason) · 100M · 60 Min (20m/section) · +1 / -0.25',
    },
    mocks: [
      {
        targetId: 'a51ce3f1-ac07-4c65-8ae1-279200c188bb',
        title: 'SBI PO Prelims 2026 Full Mock #1 (100 Qs)',
        slotNumber: 1,
        duration: 60,
        pos: 1,
        neg: 0.25,
        cutoff: 60,
        sectionalTiming: true,
        sectionalLocking: true,
        sectionDurations: {
          'English Comprehension': 20,
          'Quantitative Aptitude': 20,
          'Reasoning Ability': 20,
        },
        quotas: [
          { count: 30, match: (q) => normalizeTextKey(q.section_name) === 'english comprehension', prefer: ['English Comprehension'] },
          { count: 35, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 35, match: (q) => normalizeTextKey(q.section_name) === 'reasoning ability', prefer: ['Reasoning Ability'] },
        ],
      },
    ],
  },
  {
    slug: 'upsc-cse-prelims',
    pattern: {
      questions: 100,
      marks: 200,
      duration_minutes: 120,
      positive_marks: 2,
      negative_marks: 0.67,
      negative_label: '-1/3',
      summary: 'GS I: 100 Qs / 200M · CSAT II: 80 Qs / 200M · 120 Min/paper · -1/3 Negative',
    },
    mocks: [
      {
        targetId: 'a440f745-10ad-450f-af89-5befbe5bb0e3',
        title: 'UPSC CSE Prelims GS-I Full Mock #1 (100 Qs)',
        slotNumber: 1,
        duration: 120,
        pos: 2,
        neg: 0.67,
        cutoff: 95,
        quotas: [
          { count: 100, match: (q) => !['quantitative aptitude', 'reasoning ability', 'english comprehension'].includes(normalizeTextKey(q.section_name)), prefer: ['General Knowledge', 'General Economy', 'General Studies & UP GK', 'B.A. NEP-2020 Core', 'General Awareness', 'General Science'] },
        ],
      },
      {
        title: 'UPSC CSE Prelims CSAT Paper-II Full Mock #1 (80 Qs)',
        slotNumber: 2,
        duration: 120,
        pos: 2.5,
        neg: 0.83,
        cutoff: 66,
        quotas: [
          { count: 30, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 30, match: (q) => normalizeTextKey(q.section_name) === 'reasoning ability', prefer: ['Reasoning Ability'] },
          { count: 20, match: (q) => normalizeTextKey(q.section_name) === 'english comprehension', prefer: ['English Comprehension'] },
        ],
      },
    ],
  },
  {
    slug: 'uppsc-pcs',
    pattern: {
      questions: 150,
      marks: 200,
      duration_minutes: 120,
      positive_marks: 1.33,
      negative_marks: 0.44,
      negative_label: '-1/3',
      summary: 'GS Paper I: 150 Qs · 200 Marks · 120 Min · +1.33 / -0.44 (-1/3) Negative',
    },
    mocks: [
      {
        targetId: '58a71444-95f1-4634-b040-7acf204ea4a3',
        title: 'UPPSC PCS Prelims GS Paper-I Full Mock #1 (150 Qs)',
        slotNumber: 1,
        duration: 120,
        pos: 1.33,
        neg: 0.44,
        cutoff: 125,
        quotas: [
          { count: 150, match: (q) => !['quantitative aptitude', 'reasoning ability', 'english comprehension', 'general hindi'].includes(normalizeTextKey(q.section_name)), prefer: ['General Awareness', 'General Knowledge', 'General Studies & UP GK', 'General Economy', 'General Science', 'B.A. NEP-2020 Core', 'Banking Awareness'] },
        ],
      },
    ],
  },
  {
    slug: 'uppsc-ro-aro',
    pattern: {
      questions: 140,
      marks: 140,
      duration_minutes: 120,
      positive_marks: 1,
      negative_marks: 0.33,
      negative_label: '-1/3',
      summary: 'Paper 1 GS: 140 Qs (120m) + Paper 2 Hindi: 60 Qs (60m) · +1 / -1/3 Neg',
    },
    mocks: [
      {
        targetId: 'e16d431e-5ebc-42ee-a9ef-8a3f185671a8',
        title: 'UPPSC RO/ARO Prelims Paper-1 GS Full Mock #1 (140 Qs)',
        slotNumber: 1,
        duration: 120,
        pos: 1,
        neg: 0.33,
        cutoff: 88,
        quotas: [
          { count: 140, match: (q) => normalizeTextKey(q.section_name) !== 'general hindi', prefer: ['General Knowledge', 'General Studies & UP GK', 'UP Special & Rural Development', 'General Awareness', 'University NEP-2020 Core'] },
        ],
      },
      {
        title: 'UPPSC RO/ARO Prelims Paper-2 Hindi Full Mock #1 (60 Qs)',
        slotNumber: 2,
        duration: 60,
        pos: 1,
        neg: 0.33,
        cutoff: 48,
        quotas: [
          { count: 60, match: (q) => normalizeTextKey(q.section_name) === 'general hindi', prefer: ['General Hindi'] },
        ],
      },
    ],
  },
  {
    slug: 'upsssc-pet',
    pattern: {
      questions: 100,
      marks: 100,
      duration_minutes: 120,
      positive_marks: 1,
      negative_marks: 0.25,
      negative_label: '-0.25',
      summary: '100 Qs · 100 Marks · 120 Min · +1 / -0.25 Negative',
    },
    mocks: [
      {
        targetId: 'b9b250e1-bec2-4023-881d-fb022116e5b6',
        title: 'UPSSSC PET 2026 Full Mock #1 (100 Qs)',
        slotNumber: 1,
        duration: 120,
        pos: 1,
        neg: 0.25,
        cutoff: 68,
        quotas: [
          { count: 40, match: (q) => ['general knowledge', 'general awareness', 'general economy', 'up special & rural development', 'general science', 'moolvidhi & law'].includes(normalizeTextKey(q.section_name)), prefer: ['General Knowledge', 'General Science', 'General Economy', 'UP Special & Rural Development'] },
          { count: 25, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 15, match: (q) => normalizeTextKey(q.section_name) === 'general hindi', prefer: ['General Hindi'] },
          { count: 20, match: (q) => normalizeTextKey(q.section_name) === 'reasoning ability', prefer: ['Reasoning Ability'] },
        ],
      },
    ],
  },
  {
    slug: 'upsssc-lekhpal',
    pattern: {
      questions: 100,
      marks: 100,
      duration_minutes: 120,
      positive_marks: 1,
      negative_marks: 0.25,
      negative_label: '-0.25',
      summary: 'Revised 2026: 100 Qs (10 Hindi, 55 GS/Rural Dev/DI, 15 Computer, 20 UP Special) · 120m · -0.25',
    },
    mocks: [
      {
        targetId: '91c1ae35-a8ff-403d-a4bd-840fe2048b33',
        title: 'UPSSSC Lekhpal Revised 2026 Full Mock #1 (100 Qs)',
        slotNumber: 1,
        duration: 120,
        pos: 1,
        neg: 0.25,
        cutoff: 72,
        quotas: [
          { count: 10, match: (q) => normalizeTextKey(q.section_name) === 'general hindi', prefer: ['General Hindi'] },
          { count: 55, match: (q) => ['rural development & di', 'general studies & up gk', 'general knowledge', 'general awareness', 'static gk & science tech'].includes(normalizeTextKey(q.section_name)), prefer: ['Rural Development & DI', 'General Studies & UP GK', 'General Knowledge', 'General Awareness'] },
          { count: 15, match: (q) => ['computer awareness', 'computer knowledge', 'computer science'].includes(normalizeTextKey(q.section_name)), prefer: ['Computer Awareness', 'Computer Knowledge'] },
          { count: 20, match: (q) => ['up special & rural development', 'general studies & up gk', 'rural development & di'].includes(normalizeTextKey(q.section_name)), prefer: ['UP Special & Rural Development', 'Rural Development & DI', 'General Studies & UP GK'] },
        ],
      },
    ],
  },
  {
    slug: 'ctet',
    pattern: {
      questions: 150,
      marks: 150,
      duration_minutes: 150,
      positive_marks: 1,
      negative_marks: 0,
      negative_label: '0 Negative',
      summary: '150 Qs (CDP, Lang I/II, EVS/Sci, Maths) · 150 Marks · 150 Min · +1 / 0 Neg',
    },
    mocks: [
      {
        targetId: 'b3c65247-dbc0-47cd-b8d1-9aca5a024084',
        title: 'CTET Paper I & II 2026 Full Mock #1 (150 Qs)',
        slotNumber: 1,
        duration: 150,
        pos: 1,
        neg: 0,
        cutoff: 90,
        quotas: [
          { count: 35, match: (q) => normalizeTextKey(q.section_name) === 'teaching & pedagogy', prefer: ['Teaching & Pedagogy'] },
          { count: 35, match: (q) => normalizeTextKey(q.section_name) === 'pedagogy & evs', prefer: ['Pedagogy & EVS'] },
          { count: 30, match: (q) => normalizeTextKey(q.section_name) === 'general hindi', prefer: ['General Hindi'] },
          { count: 25, match: (q) => ['english language', 'english comprehension'].includes(normalizeTextKey(q.section_name)), prefer: ['English Language', 'English Comprehension'] },
          { count: 25, match: (q) => ['quantitative aptitude', 'general science'].includes(normalizeTextKey(q.section_name)), prefer: ['Quantitative Aptitude', 'General Science'] },
        ],
      },
    ],
  },
  {
    slug: 'up-tgt-pgt',
    pattern: {
      questions: 120,
      marks: 360,
      duration_minutes: 120,
      positive_marks: 3,
      negative_marks: 1,
      negative_label: '-1',
      summary: 'Revised 2026 (UPESSC): 120 Qs (90 Subject + 30 GS) · 360M · 120 Min · +3 / -1',
    },
    mocks: [
      {
        targetId: '54424c56-6e4b-4e3f-816a-a351f9cb76d9',
        title: 'UP TGT / PGT Revised 2026 Full Mock #1 (120 Qs)',
        slotNumber: 1,
        duration: 120,
        pos: 3,
        neg: 1,
        cutoff: 245,
        quotas: [
          { count: 90, match: (q) => ['teaching & pedagogy', 'pedagogy & evs'].includes(normalizeTextKey(q.section_name)), prefer: ['Teaching & Pedagogy', 'Pedagogy & EVS'] },
          { count: 30, match: (q) => ['general knowledge', 'general awareness', 'general studies & up gk', 'static gk & science tech'].includes(normalizeTextKey(q.section_name)), prefer: ['General Knowledge', 'General Studies & UP GK', 'General Awareness'] },
        ],
      },
    ],
  },
  {
    slug: 'upsc-cds',
    pattern: {
      questions: 100,
      marks: 100,
      duration_minutes: 120,
      positive_marks: 1,
      negative_marks: 0.33,
      negative_label: '-1/3',
      summary: '100 Qs / paper · 100M · 120 Min/paper · +1 / -1/3 Negative',
    },
    mocks: [
      {
        targetId: '323cf5bd-2868-4578-87a3-40e2be92297c',
        title: 'UPSC CDS IMA/OTA 2026 Combined Full Mock #1 (100 Qs)',
        slotNumber: 1,
        duration: 120,
        pos: 1,
        neg: 0.33,
        cutoff: 62,
        quotas: [
          { count: 35, match: (q) => normalizeTextKey(q.section_name) === 'english comprehension', prefer: ['English Comprehension'] },
          { count: 35, match: (q) => ['defence & cds', 'general awareness', 'static gk & science tech', 'general science', 'general knowledge'].includes(normalizeTextKey(q.section_name)), prefer: ['Defence & CDS', 'General Awareness', 'General Science'] },
          { count: 30, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
        ],
      },
    ],
  },
  {
    slug: 'jee-main',
    pattern: {
      questions: 75,
      marks: 300,
      duration_minutes: 180,
      positive_marks: 4,
      negative_marks: 1,
      negative_label: '-1',
      summary: '75 Qs (25 Phys + 25 Chem + 25 Math) · 300M · 180 Min · +4 / -1 Negative',
    },
    mocks: [
      {
        targetId: '9475b7ee-6e43-48c5-9200-54c0a1d6cd08',
        title: 'JEE Main 2026 Physics, Chemistry & Maths Full Mock #1 (75 Qs)',
        slotNumber: 1,
        duration: 180,
        pos: 4,
        neg: 1,
        cutoff: 125,
        quotas: [
          { count: 25, match: (q) => ['physics', 'physics & applied mechanics'].includes(normalizeTextKey(q.section_name)) || normalizeTextKey(q.chapter_name).includes('physics'), prefer: ['Physics', 'Physics & Applied Mechanics'] },
          { count: 25, match: (q) => ['chemistry', 'physical & organic chemistry'].includes(normalizeTextKey(q.section_name)) || normalizeTextKey(q.chapter_name).includes('chemistry'), prefer: ['Chemistry', 'Physical & Organic Chemistry'] },
          { count: 25, match: (q) => normalizeTextKey(q.chapter_name).includes('calculus') || normalizeTextKey(q.chapter_name).includes('linear algebra') || normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['University NEP-2020 Core', 'Quantitative Aptitude'] },
        ],
      },
    ],
  },
  {
    slug: 'neet-ug',
    pattern: {
      questions: 180,
      marks: 720,
      duration_minutes: 180,
      positive_marks: 4,
      negative_marks: 1,
      negative_label: '-1',
      summary: '180 Qs (45 Phys + 45 Chem + 90 Bio) · 720M · 180 Min · +4 / -1 Negative',
    },
    mocks: [
      {
        targetId: '49b91620-d7a5-4f5c-9c19-ae063d808ff8',
        title: 'NEET UG 2026 180-Question Full Mock #1',
        slotNumber: 1,
        duration: 180,
        pos: 4,
        neg: 1,
        cutoff: 585,
        quotas: [
          { count: 45, match: (q) => ['physics', 'physics & applied mechanics'].includes(normalizeTextKey(q.section_name)) || normalizeTextKey(q.chapter_name).includes('physics'), prefer: ['Physics', 'Physics & Applied Mechanics'] },
          { count: 45, match: (q) => ['chemistry', 'physical & organic chemistry'].includes(normalizeTextKey(q.section_name)) || normalizeTextKey(q.chapter_name).includes('chemistry'), prefer: ['Chemistry', 'Physical & Organic Chemistry'] },
          { count: 90, match: (q) => normalizeTextKey(q.section_name) === 'biology' || hasAnyKeyword(normalizeTextKey(q.chapter_name), ['biology', 'botany', 'zoology', 'physiology', 'genetics', 'biotech']), prefer: ['Biology'] },
        ],
      },
    ],
  },
  {
    slug: 'cuet-ug',
    pattern: {
      questions: 50,
      marks: 250,
      duration_minutes: 60,
      positive_marks: 5,
      negative_marks: 1,
      negative_label: '-1',
      summary: '50 Qs · 250 Marks · 60 Min · +5 / -1 Negative',
    },
    mocks: [
      {
        targetId: '9065a225-102e-4e91-9e31-ca946c7e488e',
        title: 'CUET UG 2026 General & Domain Full Mock #1 (50 Qs)',
        slotNumber: 1,
        duration: 60,
        pos: 5,
        neg: 1,
        cutoff: 175,
        quotas: [
          { count: 15, match: (q) => normalizeTextKey(q.section_name) === 'quantitative aptitude', prefer: ['Quantitative Aptitude'] },
          { count: 20, match: (q) => ['university nep-2020 core', 'b.a. nep-2020 core', 'university nep-2020 core ii'].includes(normalizeTextKey(q.section_name)), prefer: ['University NEP-2020 Core', 'B.A. NEP-2020 Core'] },
          { count: 15, match: (q) => ['physics', 'chemistry', 'biology', 'computer science', 'teaching & pedagogy'].includes(normalizeTextKey(q.section_name)), prefer: ['Biology', 'Physics', 'Chemistry'] },
        ],
      },
    ],
  },
  {
    slug: 'gate-2026',
    pattern: {
      questions: 65,
      marks: 100,
      duration_minutes: 180,
      positive_marks: 1.54,
      negative_marks: 0.51,
      negative_label: '-1/3',
      summary: '65 Qs (10 GA + 55 Core/Engg Math) · 100 Marks · 180 Min',
    },
    mocks: [
      {
        targetId: '04144467-9830-416b-92d6-db8c4514a775',
        title: 'GATE 2026 CS & General Aptitude Full Mock #1 (65 Qs)',
        slotNumber: 1,
        duration: 180,
        pos: 1.54,
        neg: 0.51,
        cutoff: 32,
        quotas: [
          { count: 10, match: (q) => ['quantitative aptitude', 'general intelligence & reasoning'].includes(normalizeTextKey(q.section_name)), prefer: ['Quantitative Aptitude'] },
          { count: 55, match: (q) => ['computer science', 'university nep-2020 core', 'university nep-2020 core ii', 'computer awareness'].includes(normalizeTextKey(q.section_name)), prefer: ['Computer Science', 'University NEP-2020 Core'] },
        ],
      },
    ],
  },
];

// ------------------------------------------------------------
// UNIVERSITY EVEN-SEMESTER SUBJECT MATCHER
// ------------------------------------------------------------
function matchUniversityQuestions(courseSlug, subjectSlug, allPubQuestions) {
  const s = subjectSlug;
  const exactRules = {
    'mathematics': (q, tb) => hasAnyKeyword(tb, ['calculus', 'linear algebra', 'matrix', 'eigen', 'differential', 'integral', 'vector', 'probability', 'permutation', 'quadratic', 'limit']) || normalizeTextKey(q.section_name) === 'quantitative aptitude',
    'physics': (q, tb) => ['physics', 'physics & applied mechanics'].includes(normalizeTextKey(q.section_name)) || hasAnyKeyword(tb, ['b.sc. — physics', 'quantum mechanics', 'b.c.a. / b.sc. — physics', 'physics']),
    'chemistry': (q, tb) => ['chemistry', 'physical & organic chemistry'].includes(normalizeTextKey(q.section_name)) || hasAnyKeyword(tb, ['b.sc. — physical chemistry', 'chemistry', 'molarity', 'enthalpy', 'orbital', 'iupac']),
    'botany': (q, tb) => hasAnyKeyword(tb, ['botany', 'plant ', 'photosynthesis', 'xylem', 'phloem', 'bryophyte', 'algae', 'ecology', 'mitosis', 'chloroplast']),
    'zoology': (q, tb) => hasAnyKeyword(tb, ['zoology', 'animal kingdom', 'human ', 'blood ', 'endocrine', 'neuron', 'genetics', 'dna', 'rna', 'enzyme', 'heart', 'kidney']),
    'computer-science': (q, tb) => ['computer science', 'computer awareness', 'computer knowledge'].includes(normalizeTextKey(q.section_name)) || hasAnyKeyword(tb, ['b.c.a.', 'computer', 'algorithm', 'sql', 'linux', 'operating system', 'automata']),
    'c-programming': (q, tb) => hasAnyKeyword(tb, ['c++', 'c programming', 'oop', 'pointer', 'polymorphism', 'virtual function', 'constructor', 'java / oop', 'python programming']),
    'digital-electronics': (q, tb) => hasAnyKeyword(tb, ['digital electronics', 'boolean', 'flip-flop', 'logic gate', 'karnaugh', 'binary', 'multiplexer', 'number system', 'data representation', 'architecture']),
    'data-structures': (q, tb) => hasAnyKeyword(tb, ['data structure', 'stack', 'queue', 'linked list', 'binary tree', 'avl', 'graph', 'sorting', 'hash', 'dijkstra', 'bfs', 'dfs', 'algorithm']),
    'financial-accounting': (q, tb) => hasAnyKeyword(tb, ['financial accounting', 'accounting standard', 'depreciation', 'balance sheet', 'trial balance', 'journal', 'ledger', 'double entry']),
    'financial-accounting-ii': (q, tb) => hasAnyKeyword(tb, ['financial accounting', 'accounting standard', 'accounting', 'branch accounting', 'royalty', 'hire purchase', 'company account']),
    'accounting-for-managers': (q, tb) => hasAnyKeyword(tb, ['cost accounting', 'accounting', 'break-even', 'marginal cost', 'variance', 'budget', 'ratio analysis']),
    'computer-networks': (q, tb) => hasAnyKeyword(tb, ['computer networks', 'osi', 'tcp/ip', 'subnet', 'ip address', 'routing', 'http', 'dns', 'internet', 'cybersecurity', 'firewall']),
    'java-programming': (q, tb) => hasAnyKeyword(tb, ['java', 'oop', 'c++ & oop', 'inheritance', 'polymorphism', 'jvm', 'interface', 'multithreading', 'exception']),
    'web-technologies': (q, tb) => hasAnyKeyword(tb, ['web tech', 'html', 'css', 'javascript', 'dom', 'rest api', 'http', 'json', 'xml', 'react']),
    'software-engineering': (q, tb) => hasAnyKeyword(tb, ['software engineering', 'sdlc', 'agile', 'cocomo', 'testing', 'uml', 'srs', 'software / mis']),
    'data-mining-warehousing': (q, tb) => hasAnyKeyword(tb, ['data mining', 'data warehous', 'olap', 'apriori', 'k-means', 'dbms', 'sql', 'machine learning', 'etl', 'star schema']),
    'cloud-computing': (q, tb) => hasAnyKeyword(tb, ['cloud', 'iaas', 'paas', 'saas', 'virtualization', 'docker', 'kubernetes', 'hypervisor', 'aws', 'microservices']),
    'management-information-systems': (q, tb) => hasAnyKeyword(tb, ['mis', 'information system', 'dss', 'erp', 'crm', 'data warehous', 'olap', 'management & ob']),
    'artificial-intelligence': (q, tb) => hasAnyKeyword(tb, ['artificial intelligence', 'neural', 'machine learning', 'backpropagation', 'overfitting', 'bayes', 'turing', 'a* search', 'heuristic', 'llm', 'automata']),
    'history': (q, tb) => hasAnyKeyword(tb, ['harappa', 'indus', 'maurya', 'ashoka', 'gupta', 'mughal', 'akbar', 'maratha', 'revolt of 1857', 'gandhi', 'congress', 'treaty', 'vedic', 'buddh', 'jain']),
    'political-science': (q, tb) => hasAnyKeyword(tb, ['political theory', 'constitution', 'article ', 'parliament', 'fundamental right', 'supreme court', 'governor', 'panchayat', 'sovereignty', 'hobbes', 'locke', 'rousseau']),
    'sociology': (q, tb) => hasAnyKeyword(tb, ['sociology', 'auguste comte', 'durkheim', 'max weber', 'karl marx', 'kinship', 'caste', 'sanskritization', 'social stratification', 'village', 'rural']),
    'economics': (q, tb) => normalizeTextKey(q.section_name) === 'general economy' || hasAnyKeyword(tb, ['economics', 'gdp', 'inflation', 'monetary policy', 'repo rate', 'elasticity', 'demand curve', 'keynes', 'fiscal']),
    'hindi': (q, tb) => normalizeTextKey(q.section_name) === 'general hindi' || hasAnyKeyword(tb, ['hindi literature', 'संधि', 'समास', 'अलंकार', 'प्रेमचंद', 'कबीर', 'तुलसीदास']),
    'english': (q, tb) => ['english comprehension', 'english language'].includes(normalizeTextKey(q.section_name)) || hasAnyKeyword(tb, ['english literature', 'shakespeare', 'sonnet', 'metaphor', 'wordsworth', 'novel']),
    'geography': (q, tb) => hasAnyKeyword(tb, ['geography', 'monsoon', 'plateau', 'atmosphere', 'ozone', 'earthquake', 'latitud', 'biosphere', 'river', 'mountain', 'coral', 'kaveri', 'himalaya']),
    'business-management': (q, tb) => hasAnyKeyword(tb, ['management & ob', 'fayol', 'taylor', 'maslow', 'strategic mgmt', 'management', 'leadership', 'planning', 'organizing']),
    'marketing': (q, tb) => hasAnyKeyword(tb, ['marketing', '4 ps', 'consumer', 'segmentation', 'branding', 'pricing', 'promotion', 'digital marketing']),
    'marketing-management': (q, tb) => hasAnyKeyword(tb, ['marketing', '4 ps', 'product life cycle', 'consumer', 'segmentation', 'branding', 'digital marketing']),
    'e-commerce': (q, tb) => hasAnyKeyword(tb, ['e-commerce', 'ecommerce', 'digital marketing', 'upi', 'payment gateway', 'b2b', 'b2c', 'ssl', 'seo', 'web tech']),
    'digital-marketing': (q, tb) => hasAnyKeyword(tb, ['digital marketing', 'seo', 'sem', 'cpc', 'ctr', 'social media', 'e-commerce', 'marketing']),
    'entrepreneurship': (q, tb) => hasAnyKeyword(tb, ['entrepreneur', 'startup', 'msme', 'venture capital', 'angel investor', 'innovation', 'business plan', 'management & ob']),
    'income-tax-law-accounts': (q, tb) => hasAnyKeyword(tb, ['income tax', 'assessment year', 'previous year', 'capital gains', '80c', 'tds', 'gst', 'tax', 'financial accounting']),
    'auditing': (q, tb) => hasAnyKeyword(tb, ['audit', 'vouching', 'statutory auditor', 'caro', 'internal control', 'accounting standard', 'corporate law']),
    'financial-markets': (q, tb) => hasAnyKeyword(tb, ['financial market', 'sebi', 'money market', 'treasury bill', 'ipo', 'stock exchange', 'nifty', 'capital market', 'banking awareness']),
    'human-resource-management': (q, tb) => hasAnyKeyword(tb, ['human resource', 'hrm', 'job evaluation', '360-degree', 'recruitment', 'training', 'appraisal', 'maslow', 'herzberg']),
    'organizational-behaviour': (q, tb) => hasAnyKeyword(tb, ['organizational behaviour', 'management & ob', 'maslow', 'herzberg', 'perception', 'group dynamics', 'leadership', 'motivation']),
    'business-communication': (q, tb) => hasAnyKeyword(tb, ['business communication', 'grapevine', 'semantic barrier', 'non-verbal', 'memo', 'feedback', 'communication', 'letter', 'speech', 'idiom', 'grammar & error']),
    'business-environment': (q, tb) => hasAnyKeyword(tb, ['business environment', 'pestle', 'swot', 'fema', 'monetary', 'rbi', 'inflation', 'fiscal', 'gdp']),
    'consumer-behaviour': (q, tb) => hasAnyKeyword(tb, ['consumer behaviour', 'cognitive dissonance', 'vals', 'reference group', 'maslow', 'buyer', 'marketing']),
    'research-methodology': (q, tb) => hasAnyKeyword(tb, ['research', 'hypothesis', 'type i error', 'null hypothesis', 'sampling', 'likert', 'chi-square', 'anova', 'standard deviation']),
    'financial-management': (q, tb) => hasAnyKeyword(tb, ['financial management', 'npv', 'wacc', 'capm', 'beta', 'dividend', 'working capital', 'leverage', 'eps']),
    'project-management': (q, tb) => hasAnyKeyword(tb, ['project management', 'cpm', 'pert', 'critical path', 'gantt', 'wbs', 'float', 'software engineering', 'operations research', 'agile', 'scrum', 'sdlc', 'milestone']),
    'corporate-governance-ethics': (q, tb) => hasAnyKeyword(tb, ['corporate governance', 'ethics', 'csr', 'section 135', 'independent director', 'whistleblower', 'corporate law', 'companies act']),
    'e-business-strategy': (q, tb) => hasAnyKeyword(tb, ['e-business', 'e-commerce', 'value chain', 'porter', 'strategic mgmt', 'erp', 'crm', 'cloud', 'digital marketing']),
  };

  const fn = exactRules[s];
  if (!fn) return [];

  // Prefer university-authored / domain questions first so University tests feel authentic
  const tier1 = [];
  const tier2 = [];
  for (const q of allPubQuestions) {
    const tb = textBlob(q);
    if (!fn(q, tb)) continue;
    const ch = normalizeTextKey(q.chapter_name);
    if (
      ch.startsWith('b.sc') ||
      ch.startsWith('b.c.a') ||
      ch.startsWith('b.a.') ||
      ch.startsWith('b.com') ||
      ch.startsWith('b.b.a') ||
      normalizeTextKey(q.section_name).includes('nep-2020')
    ) {
      tier1.push(q);
    } else {
      tier2.push(q);
    }
  }
  return [...tier1, ...tier2];
}

async function main() {
  const db = createCliSupabase();

  const [exams, questions, maps, mocks, mtq, attempts, courses, sems, univSubjs] = await Promise.all([
    fetchAll(db, 'exams', 'id, slug, name, pattern_json'),
    fetchAll(db, 'questions', 'id, section_name, chapter_name, topic_name, question_en, status'),
    fetchAll(db, 'question_exam_map', 'question_id, exam_id'),
    fetchAll(db, 'mock_tests', 'id, exam_id, university_subject_id, title, test_type, slot_number, duration_minutes, positive_marks, negative_marks, total_marks, is_published'),
    fetchAll(db, 'mock_test_questions', 'test_id, question_id'),
    fetchAll(db, 'test_attempts', 'test_id'),
    fetchAll(db, 'university_courses', 'id, slug, name'),
    fetchAll(db, 'university_semesters', 'id, course_id, semester_number, exam_mode'),
    fetchAll(db, 'university_subjects', 'id, semester_id, name, slug, sort_order'),
  ]);

  const pubQuestions = questions.filter((q) => q.status === 'published');
  const qById = new Map(pubQuestions.map((q) => [q.id, q]));
  const examBySlug = new Map(exams.map((e) => [e.slug, e]));
  const attemptedSet = new Set(attempts.map((a) => a.test_id));

  // Build exam -> question array
  const examPoolMap = new Map();
  for (const m of maps) {
    const q = qById.get(m.question_id);
    if (!q) continue;
    if (!examPoolMap.has(m.exam_id)) examPoolMap.set(m.exam_id, []);
    examPoolMap.get(m.exam_id).push(q);
  }

  console.log(`Loaded ${pubQuestions.length} published Qs | Dry run = ${IS_DRY_RUN}`);
  console.log('\n=== PART 1: COMPETITIVE 2026 EXAM ALIGNMENT ===');

  let updatedMocks = 0;
  let createdMocks = 0;

  for (const examCfg of EXAM_2026_SPECS) {
    const exam = examBySlug.get(examCfg.slug);
    if (!exam) {
      console.warn(`SKIP exam missing in DB: ${examCfg.slug}`);
      continue;
    }

    if (!IS_DRY_RUN) {
      const { error: patErr } = await db
        .from('exams')
        .update({ pattern_json: examCfg.pattern })
        .eq('id', exam.id);
      if (patErr) console.warn(`Pattern update warning (${exam.slug}): ${patErr.message}`);
    }

    const pool = examPoolMap.get(exam.id) || [];

    for (const mCfg of examCfg.mocks) {
      const usedIds = new Set();
      const pickedAll = [];
      const breakdown = [];

      for (const quota of mCfg.quotas) {
        const subset = pool.filter((q) => quota.match(q));
        const picked = pickFromPool(subset, quota.count, usedIds, quota.prefer || []);
        if (picked.length < quota.count) {
          // Fill remaining safely from broader pool only if minor shortage
          const fill = pickFromPool(pool, quota.count - picked.length, usedIds, quota.prefer || []);
          picked.push(...fill);
          console.warn(
            `  [WARN] ${examCfg.slug} "${mCfg.title}" quota fallback filled ${fill.length} extra Qs`
          );
        }
        pickedAll.push(...picked);
        breakdown.push(`${picked.length}`);
      }

      const expectedCount = mCfg.quotas.reduce((acc, q) => acc + q.count, 0);
      const totalMarks = Math.round(pickedAll.length * mCfg.pos);

      // Find existing target test (explicit targetId OR matching title/slot for exam)
      let existingRow = mCfg.targetId
        ? mocks.find((m) => m.id === mCfg.targetId)
        : mocks.find(
            (m) =>
              m.exam_id === exam.id &&
              !m.university_subject_id &&
              m.test_type === 'full_mock' &&
              (normalizeTextKey(m.title) === normalizeTextKey(mCfg.title) || m.slot_number === mCfg.slotNumber) &&
              !attemptedSet.has(m.id)
          );

      if (existingRow && attemptedSet.has(existingRow.id)) {
        console.warn(`  [PROTECTED] Skipping update on attempted mock ${existingRow.id}`);
        continue;
      }

      console.log(
        `  [${examCfg.slug}] ${existingRow ? 'UPDATE' : 'CREATE'} slot=${mCfg.slotNumber} | Qs=${pickedAll.length}/${expectedCount} (${breakdown.join('+')}) | ${mCfg.duration}m | +${mCfg.pos}/-${mCfg.neg} (${totalMarks}M) | "${mCfg.title}"`
      );

      if (IS_DRY_RUN) continue;

      const rowPayload = {
        exam_id: exam.id,
        university_subject_id: null,
        title: mCfg.title,
        test_type: 'full_mock',
        slot_number: mCfg.slotNumber,
        duration_minutes: mCfg.duration,
        positive_marks: mCfg.pos,
        negative_marks: mCfg.neg,
        total_marks: totalMarks,
        cutoff_marks: mCfg.cutoff ?? null,
        sectional_timing_enabled: Boolean(mCfg.sectionalTiming),
        sectional_locking_enabled: Boolean(mCfg.sectionalLocking),
        section_durations: mCfg.sectionDurations || {},
        is_free: true,
        is_published: true,
        status: 'published',
      };

      let testId = existingRow?.id ?? null;
      if (testId) {
        const up = await updateRowWithColumnFallback(db, 'mock_tests', testId, rowPayload);
        if (up.error) throw new Error(`Update mock failed (${mCfg.title}): ${up.error.message}`);
        const { error: delErr } = await db.from('mock_test_questions').delete().eq('test_id', testId);
        if (delErr) throw new Error(`Delete mtq failed (${testId}): ${delErr.message}`);
        updatedMocks += 1;
      } else {
        const ins = await insertSingleWithColumnFallback(db, 'mock_tests', rowPayload, 'id');
        if (ins.error || !ins.data?.id) throw new Error(`Insert mock failed (${mCfg.title}): ${ins.error?.message}`);
        testId = ins.data.id;
        createdMocks += 1;
      }

      const mtqRows = pickedAll.map((q, idx) => ({
        test_id: testId,
        question_id: q.id,
        question_order: idx + 1,
      }));
      for (let i = 0; i < mtqRows.length; i += 200) {
        const { error: linkErr } = await db.from('mock_test_questions').insert(mtqRows.slice(i, i + 200));
        if (linkErr) throw new Error(`Link mtq failed (${testId}): ${linkErr.message}`);
      }
    }
  }

  console.log('\n=== PART 2: UNIVERSITY NEP-2020 EVEN-SEMESTER MCQ TESTS (75 SUBJECTS) ===');
  const courseById = new Map(courses.map((c) => [c.id, c]));
  const semById = new Map(sems.map((s) => [s.id, s]));

  const evenSubjs = univSubjs
    .filter((s) => {
      const sem = semById.get(s.semester_id);
      return sem && (sem.semester_number % 2 === 0 || sem.exam_mode === 'mcq');
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  let univCreated = 0;
  let univUpdated = 0;
  let minPool = 999;

  for (const subj of evenSubjs) {
    const sem = semById.get(subj.semester_id);
    const course = courseById.get(sem.course_id);
    const pool = matchUniversityQuestions(course.slug, subj.slug, pubQuestions);

    if (pool.length < minPool) minPool = pool.length;

    // Offset start index cleanly across semesters (Sem 2 -> 0, Sem 4 -> 8, Sem 6 -> 16) so questions feel varied
    const semShift = sem.semester_number === 6 ? 16 : sem.semester_number === 4 ? 8 : 0;
    const rotated = pool.length > 0 ? [...pool.slice(semShift % pool.length), ...pool.slice(0, semShift % pool.length)] : [];

    // Slot 1: always 25 Qs (or all available if pool >= 15)
    const targetCount1 = Math.min(25, rotated.length);
    const slotPlans = [];
    if (targetCount1 >= 15) {
      slotPlans.push({ slotNumber: 1, picked: rotated.slice(0, targetCount1) });
    }
    // Slot 2: where >= 50 unique questions exist
    if (rotated.length >= 50) {
      slotPlans.push({ slotNumber: 2, picked: rotated.slice(25, 50) });
    }

    if (slotPlans.length === 0) {
      console.warn(`  [LOW POOL] ${course.name} Sem ${sem.semester_number} - ${subj.name} (${subj.slug}): only ${pool.length} Qs!`);
      continue;
    }

    for (const sp of slotPlans) {
      const title = `${course.name} Sem ${sem.semester_number} — ${subj.name} MCQ Set #${sp.slotNumber}`;
      const existingUniv = mocks.find(
        (m) => m.university_subject_id === subj.id && m.test_type !== 'pyq_mock' && Number(m.slot_number) === sp.slotNumber
      );

      if (existingUniv && attemptedSet.has(existingUniv.id)) {
        continue;
      }

      if (IS_DRY_RUN) {
        if (sp.slotNumber === 1) {
          console.log(`  [${course.slug} sem${sem.semester_number}] ${subj.name} | pool=${pool.length} | Slot #1 Qs=${sp.picked.length}${slotPlans.length > 1 ? ' + Slot #2' : ''}`);
        }
        continue;
      }

      const rowPayload = {
        exam_id: null,
        university_subject_id: subj.id,
        subject_name: subj.name,
        title,
        test_type: 'topic',
        slot_number: sp.slotNumber,
        duration_minutes: 30,
        positive_marks: 2,
        negative_marks: 0,
        total_marks: sp.picked.length * 2,
        is_free: true,
        is_published: true,
        status: 'published',
        section_durations: {},
      };

      let testId = existingUniv?.id ?? null;
      if (testId) {
        await updateRowWithColumnFallback(db, 'mock_tests', testId, rowPayload);
        await db.from('mock_test_questions').delete().eq('test_id', testId);
        univUpdated += 1;
      } else {
        const ins = await insertSingleWithColumnFallback(db, 'mock_tests', rowPayload, 'id');
        if (ins.error || !ins.data?.id) throw new Error(`Univ mock failed (${title}): ${ins.error?.message}`);
        testId = ins.data.id;
        univCreated += 1;
      }

      const mtqRows = sp.picked.map((q, idx) => ({
        test_id: testId,
        question_id: q.id,
        question_order: idx + 1,
      }));
      await insertRowsWithColumnFallback(db, 'mock_test_questions', mtqRows, 'test_id');
    }
  }

  console.log(`\nSummary (dryRun=${IS_DRY_RUN}):`);
  console.log(`  Competitive mocks: updated=${updatedMocks}, created=${createdMocks}`);
  console.log(`  University Even-Sem subjects checked: ${evenSubjs.length} (min matched pool=${minPool}), created=${univCreated}, updated=${univUpdated}`);
}

main().catch((err) => {
  console.error('Alignment error:', err.message);
  process.exitCode = 1;
});
