import { createCliSupabase } from './supabase-cli.mjs';

function toSlug(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const COMPETITIVE_CATALOG = [
  {
    name: 'SSC',
    slug: 'ssc',
    display_order: 1,
    exams: [
      {
        name: 'SSC CGL',
        slug: 'ssc-cgl',
        description: 'Combined Graduate Level Tier-1 & Tier-2 Bilingual Mock Tests & PYQs',
        official_source_url: 'https://ssc.gov.in',
        stages_json: ['Tier-1', 'Tier-2'],
        pattern_json: {
          summary: '100 Qs · 200 Marks · 60 Min · +2 / -0.50 Negative (15 min/section)',
          questions: 100,
          marks: 200,
          duration_minutes: 60,
          positive_marks: 2,
          negative_marks: 0.5,
          negative_label: '-0.50',
        },
        subjects: [
          { name: 'Reasoning', question_count: 25, max_marks: 50 },
          { name: 'General Awareness', question_count: 25, max_marks: 50 },
          { name: 'Quantitative Aptitude', question_count: 25, max_marks: 50 },
          { name: 'English Comprehension', question_count: 25, max_marks: 50 },
        ],
      },
      {
        name: 'SSC CHSL',
        slug: 'ssc-chsl',
        description: 'SSC Combined Higher Secondary Level Tier-1 & Tier-2 Mock Tests & PYQs',
        official_source_url: 'https://ssc.gov.in',
        stages_json: ['Tier-1', 'Tier-2'],
        pattern_json: {
          summary: '100 Qs · 200 Marks · 60 Min · +2 / -0.50 Negative (15 min/section)',
          questions: 100,
          marks: 200,
          duration_minutes: 60,
          positive_marks: 2,
          negative_marks: 0.5,
          negative_label: '-0.50',
        },
        subjects: [
          { name: 'Reasoning', question_count: 25, max_marks: 50 },
          { name: 'General Awareness', question_count: 25, max_marks: 50 },
          { name: 'Quantitative Aptitude', question_count: 25, max_marks: 50 },
          { name: 'English Comprehension', question_count: 25, max_marks: 50 },
        ],
      },
      {
        name: 'SSC GD',
        slug: 'ssc-gd',
        description: 'SSC GD Constable CBT Bilingual Mock Tests & Previous Year Papers',
        official_source_url: 'https://ssc.gov.in',
        stages_json: ['CBT', 'PET / PST'],
        pattern_json: {
          summary: '80 Qs · 160 Marks · 60 Min · +2 / -0.25 Negative',
          questions: 80,
          marks: 160,
          duration_minutes: 60,
          positive_marks: 2,
          negative_marks: 0.25,
          negative_label: '-0.25',
        },
        subjects: [
          { name: 'Reasoning', question_count: 20, max_marks: 40 },
          { name: 'GK & General Awareness', question_count: 20, max_marks: 40 },
          { name: 'Elementary Mathematics', question_count: 20, max_marks: 40 },
          { name: 'English / Hindi', question_count: 20, max_marks: 40 },
        ],
      },
      {
        name: 'SSC CPO',
        slug: 'ssc-cpo',
        description: 'SSC CPO SI Delhi Police & CAPF Paper-I & Paper-II Mock Tests',
        official_source_url: 'https://ssc.gov.in',
        stages_json: ['Paper I', 'PET / PST', 'Paper II'],
        pattern_json: {
          summary: '100 Qs · 100 Marks · 60 Min · +1 / -0.25 Negative (Paper II: 160 Qs / 320 M)',
          questions: 100,
          marks: 100,
          duration_minutes: 60,
          positive_marks: 1,
          negative_marks: 0.25,
          negative_label: '-0.25',
        },
        subjects: [
          { name: 'Reasoning', question_count: 25, max_marks: 25 },
          { name: 'GK & General Awareness', question_count: 25, max_marks: 25 },
          { name: 'Quantitative Aptitude', question_count: 25, max_marks: 25 },
          { name: 'English Comprehension', question_count: 25, max_marks: 25 },
        ],
      },
    ],
  },
  {
    name: 'Police',
    slug: 'police',
    display_order: 2,
    exams: [
      {
        name: 'UP Police SI / Daroga',
        slug: 'up-police-si',
        description: 'UP Police Sub-Inspector (Daroga) Bilingual CBT Mock Tests & PYQs',
        official_source_url: 'https://uppbpb.gov.in',
        stages_json: ['Online CBT', 'DV & PST', 'PET'],
        pattern_json: {
          summary: '160 Qs · 400 Marks · 120 Min · +2.5 / No Negative Marking',
          questions: 160,
          marks: 400,
          duration_minutes: 120,
          positive_marks: 2.5,
          negative_marks: 0,
          negative_label: 'No Negative',
        },
        subjects: [
          { name: 'General Hindi', question_count: 40, max_marks: 100 },
          { name: 'Law / Constitution & GK', question_count: 40, max_marks: 100 },
          { name: 'Numerical & Mental Ability', question_count: 40, max_marks: 100 },
          { name: 'Mental Aptitude / IQ & Reasoning', question_count: 40, max_marks: 100 },
        ],
      },
      {
        name: 'UP Police Constable',
        slug: 'up-police',
        alternateSlugs: ['up-police-constable'],
        description: 'UP Police Constable Bilingual Mock Tests & Previous Year Papers',
        official_source_url: 'https://uppbpb.gov.in',
        stages_json: ['Written Exam', 'DV & PST', 'PET'],
        pattern_json: {
          summary: '150 Qs · 300 Marks · 120 Min · +2 / -0.50 Negative',
          questions: 150,
          marks: 300,
          duration_minutes: 120,
          positive_marks: 2,
          negative_marks: 0.5,
          negative_label: '-0.50',
        },
        subjects: [
          { name: 'General Knowledge', question_count: 38, max_marks: 76 },
          { name: 'General Hindi', question_count: 37, max_marks: 74 },
          { name: 'Numerical & Mental Ability', question_count: 38, max_marks: 76 },
          { name: 'Mental Aptitude & Reasoning', question_count: 37, max_marks: 74 },
        ],
      },
    ],
  },
  {
    name: 'Railways',
    slug: 'railways',
    display_order: 3,
    exams: [
      {
        name: 'RRB NTPC',
        slug: 'rrb-ntpc',
        description: 'Railway RRB NTPC CBT-1 & CBT-2 Bilingual Mock Tests & PYQs',
        official_source_url: 'https://www.rrbcdg.gov.in',
        stages_json: ['CBT-1', 'CBT-2', 'CBAT / Skill Test'],
        pattern_json: {
          summary: '100 Qs · 100 Marks · 90 Min · +1 / -0.33 Negative',
          questions: 100,
          marks: 100,
          duration_minutes: 90,
          positive_marks: 1,
          negative_marks: 0.33,
          negative_label: '-0.33',
        },
        subjects: [
          { name: 'Mathematics', question_count: 30, max_marks: 30 },
          { name: 'General Intelligence & Reasoning', question_count: 30, max_marks: 30 },
          { name: 'General Awareness', question_count: 40, max_marks: 40 },
        ],
      },
      {
        name: 'RRB Group D',
        slug: 'rrb-group-d',
        description: 'Railway RRB Group D Level-1 CBT Bilingual Mock Tests & PYQs',
        official_source_url: 'https://www.rrbcdg.gov.in',
        stages_json: ['CBT', 'PET', 'DV & Medical'],
        pattern_json: {
          summary: '100 Qs · 100 Marks · 90 Min · +1 / -0.33 Negative',
          questions: 100,
          marks: 100,
          duration_minutes: 90,
          positive_marks: 1,
          negative_marks: 0.33,
          negative_label: '-0.33',
        },
        subjects: [
          { name: 'General Science', question_count: 25, max_marks: 25 },
          { name: 'Mathematics', question_count: 25, max_marks: 25 },
          { name: 'Reasoning', question_count: 30, max_marks: 30 },
          { name: 'General Awareness & CA', question_count: 20, max_marks: 20 },
        ],
      },
    ],
  },
  {
    name: 'Banking',
    slug: 'banking',
    display_order: 4,
    exams: [
      {
        name: 'IBPS PO Prelims',
        slug: 'ibps-po-prelims',
        description: 'IBPS PO Prelims 2026 Sectional-Timed CBT Mock Tests & PYQs',
        official_source_url: 'https://www.ibps.in',
        stages_json: ['Prelims', 'Mains', 'Interview'],
        pattern_json: {
          summary: '100 Qs · 100 Marks · 60 Min (20 min/section) · -0.25 Negative',
          questions: 100,
          marks: 100,
          duration_minutes: 60,
          positive_marks: 1,
          negative_marks: 0.25,
          negative_label: '-0.25',
        },
        subjects: [
          { name: 'English Language', question_count: 30, max_marks: 30 },
          { name: 'Quantitative Aptitude', question_count: 35, max_marks: 30 },
          { name: 'Reasoning Ability', question_count: 35, max_marks: 40 },
        ],
      },
      {
        name: 'SBI PO Prelims',
        slug: 'sbi-po-prelims',
        description: 'SBI PO Prelims 2026 Bilingual CBT Mock Tests & Previous Papers',
        official_source_url: 'https://sbi.co.in/careers',
        stages_json: ['Prelims', 'Mains', 'Psychometric & Interview'],
        pattern_json: {
          summary: '100 Qs · 100 Marks · 60 Min (20 min/section) · -0.25 Negative',
          questions: 100,
          marks: 100,
          duration_minutes: 60,
          positive_marks: 1,
          negative_marks: 0.25,
          negative_label: '-0.25',
        },
        subjects: [
          { name: 'English Language', question_count: 40, max_marks: 40 },
          { name: 'Quantitative Aptitude', question_count: 30, max_marks: 30 },
          { name: 'Reasoning Ability', question_count: 30, max_marks: 30 },
        ],
      },
    ],
  },
  {
    name: 'UPSC & State PSC',
    slug: 'upsc-state-psc',
    display_order: 5,
    exams: [
      {
        name: 'UPSC CSE Prelims',
        slug: 'upsc-cse-prelims',
        description: 'UPSC Civil Services Prelims GS Paper I & CSAT Paper II Mock Tests',
        official_source_url: 'https://upsc.gov.in',
        stages_json: ['Prelims (GS + CSAT)', 'Mains', 'Interview'],
        pattern_json: {
          summary: 'GS I: 100 Qs / 200 M + CSAT: 80 Qs / 200 M · 120 Min/paper · -1/3 Negative',
          questions: 100,
          marks: 200,
          duration_minutes: 120,
          positive_marks: 2,
          negative_marks: 0.67,
          negative_label: '-1/3',
        },
        subjects: [
          { name: 'General Studies Paper I', question_count: 100, max_marks: 200 },
          { name: 'CSAT Paper II', question_count: 80, max_marks: 200 },
        ],
      },
      {
        name: 'UPPSC PCS',
        slug: 'uppsc-pcs',
        description: 'UPPSC Prelims GS & CSAT Mock Tests & PYQs',
        official_source_url: 'https://uppsc.up.nic.in',
        stages_json: ['Prelims', 'Mains', 'Interview'],
        pattern_json: {
          summary: 'GS I: 150 Qs / 200 M + CSAT: 100 Qs / 200 M · 120 Min · -1/3 Negative',
          questions: 150,
          marks: 200,
          duration_minutes: 120,
          positive_marks: 1.33,
          negative_marks: 0.44,
          negative_label: '-1/3',
        },
        subjects: [
          { name: 'General Studies Paper I', question_count: 150, max_marks: 200 },
          { name: 'CSAT Paper II', question_count: 100, max_marks: 200 },
        ],
      },
      {
        name: 'UPPSC RO/ARO Prelims',
        slug: 'uppsc-ro-aro',
        description: 'UPPSC Review Officer / Assistant Review Officer Prelims Mock Tests',
        official_source_url: 'https://uppsc.up.nic.in',
        stages_json: ['Prelims', 'Mains'],
        pattern_json: {
          summary: '200 Qs · 200 Marks · 180 Min (120 + 60) · +1 / -1/3 Negative',
          questions: 200,
          marks: 200,
          duration_minutes: 180,
          positive_marks: 1,
          negative_marks: 0.33,
          negative_label: '-1/3',
        },
        subjects: [
          { name: 'General Studies', question_count: 140, max_marks: 140 },
          { name: 'General Hindi', question_count: 60, max_marks: 60 },
        ],
      },
      {
        name: 'UPSSSC PET',
        slug: 'upsssc-pet',
        description: 'UPSSSC Preliminary Eligibility Test Bilingual Mock Tests & PYQs',
        official_source_url: 'https://upsssc.gov.in',
        stages_json: ['Written Exam'],
        pattern_json: {
          summary: '100 Qs · 100 Marks · 120 Min · +1 / -0.25 Negative',
          questions: 100,
          marks: 100,
          duration_minutes: 120,
          positive_marks: 1,
          negative_marks: 0.25,
          negative_label: '-0.25',
        },
        subjects: [
          { name: 'General Studies & Polity', question_count: 35, max_marks: 35 },
          { name: 'Arithmetic, Graphs & DI', question_count: 25, max_marks: 25 },
          { name: 'General Hindi & English', question_count: 20, max_marks: 20 },
          { name: 'Reasoning, Science & CA', question_count: 20, max_marks: 20 },
        ],
      },
      {
        name: 'UPSSSC Lekhpal',
        slug: 'upsssc-lekhpal',
        description: 'UPSSSC Rajaswa Lekhpal Revised 2026 Pattern Mock Tests',
        official_source_url: 'https://upsssc.gov.in',
        stages_json: ['Mains Written'],
        pattern_json: {
          summary: '100 Qs · 100 Marks · 120 Min · +1 / -0.25 Negative',
          questions: 100,
          marks: 100,
          duration_minutes: 120,
          positive_marks: 1,
          negative_marks: 0.25,
          negative_label: '-0.25',
        },
        subjects: [
          { name: 'General Hindi', question_count: 10, max_marks: 10 },
          { name: 'General Studies & Rural Dev', question_count: 55, max_marks: 55 },
          { name: 'Computer & IT', question_count: 15, max_marks: 15 },
          { name: 'UP Special', question_count: 20, max_marks: 20 },
        ],
      },
    ],
  },
  {
    name: 'Teaching',
    slug: 'teaching',
    display_order: 6,
    exams: [
      {
        name: 'CTET Paper I & II',
        slug: 'ctet',
        description: 'Central Teacher Eligibility Test Paper I & II Bilingual Mock Tests',
        official_source_url: 'https://ctet.nic.in',
        stages_json: ['Paper I (Classes I-V)', 'Paper II (Classes VI-VIII)'],
        pattern_json: {
          summary: '150 Qs · 150 Marks · 150 Min · +1 / No Negative Marking',
          questions: 150,
          marks: 150,
          duration_minutes: 150,
          positive_marks: 1,
          negative_marks: 0,
          negative_label: 'No Negative',
        },
        subjects: [
          { name: 'Child Development & Pedagogy', question_count: 30, max_marks: 30 },
          { name: 'Language I & II', question_count: 60, max_marks: 60 },
          { name: 'Mathematics & EVS (Paper I)', question_count: 60, max_marks: 60 },
          { name: 'Maths & Science / Social Studies (Paper II)', question_count: 60, max_marks: 60 },
        ],
      },
      {
        name: 'UP TGT / PGT',
        slug: 'up-tgt-pgt',
        description: 'UP TGT & PGT Revised 2026 Pattern Subject + GS Mock Tests',
        official_source_url: 'https://upessc.up.gov.in',
        stages_json: ['Written Exam', 'Interview (PGT)'],
        pattern_json: {
          summary: '120 Qs · 360 Marks · 120 Min · +3 / -1 Negative',
          questions: 120,
          marks: 360,
          duration_minutes: 120,
          positive_marks: 3,
          negative_marks: 1,
          negative_label: '-1',
        },
        subjects: [
          { name: 'Subject-Specific Paper', question_count: 90, max_marks: 270 },
          { name: 'General Studies', question_count: 30, max_marks: 90 },
        ],
      },
    ],
  },
  {
    name: 'Defence',
    slug: 'defence',
    display_order: 7,
    exams: [
      {
        name: 'UPSC CDS',
        slug: 'upsc-cds',
        description: 'Combined Defence Services (IMA/INA/AFA/OTA) Bilingual Mock Tests',
        official_source_url: 'https://upsc.gov.in',
        stages_json: ['Written Exam', 'SSB Interview'],
        pattern_json: {
          summary: '340 Qs · 300 Marks · 120 Min/paper · -1/3 Negative',
          questions: 340,
          marks: 300,
          duration_minutes: 120,
          positive_marks: 1,
          negative_marks: 0.33,
          negative_label: '-1/3',
        },
        subjects: [
          { name: 'English', question_count: 120, max_marks: 100 },
          { name: 'General Knowledge', question_count: 120, max_marks: 100 },
          { name: 'Elementary Mathematics', question_count: 100, max_marks: 100 },
        ],
      },
    ],
  },
  {
    name: 'Engineering & Medical',
    slug: 'engineering-medical',
    display_order: 8,
    exams: [
      {
        name: 'JEE Main',
        slug: 'jee-main',
        description: 'NTA JEE Main B.E./B.Tech CBT Mock Tests & Previous Year Shifts',
        official_source_url: 'https://jeemain.nta.nic.in',
        stages_json: ['Session 1', 'Session 2'],
        pattern_json: {
          summary: '75 Qs · 300 Marks · 180 Min · +4 / -1 Negative (0 on Numerical)',
          questions: 75,
          marks: 300,
          duration_minutes: 180,
          positive_marks: 4,
          negative_marks: 1,
          negative_label: '-1',
        },
        subjects: [
          { name: 'Physics', question_count: 25, max_marks: 100 },
          { name: 'Chemistry', question_count: 25, max_marks: 100 },
          { name: 'Mathematics', question_count: 25, max_marks: 100 },
        ],
      },
      {
        name: 'NEET UG',
        slug: 'neet-ug',
        description: 'NTA NEET UG Medical Entrance Bilingual Mock Tests & PYQs',
        official_source_url: 'https://neet.nta.nic.in',
        stages_json: ['UG Medical Entrance'],
        pattern_json: {
          summary: '180 Qs · 720 Marks · 180 Min · +4 / -1 Negative',
          questions: 180,
          marks: 720,
          duration_minutes: 180,
          positive_marks: 4,
          negative_marks: 1,
          negative_label: '-1',
        },
        subjects: [
          { name: 'Physics', question_count: 45, max_marks: 180 },
          { name: 'Chemistry', question_count: 45, max_marks: 180 },
          { name: 'Biology', question_count: 90, max_marks: 360 },
        ],
      },
      {
        name: 'CUET UG',
        slug: 'cuet-ug',
        description: 'NTA CUET UG Languages, Domain Subjects & General Test Mocks',
        official_source_url: 'https://cuet.nta.nic.in',
        stages_json: ['Languages', 'Domain Subjects', 'General Test'],
        pattern_json: {
          summary: '40-50 Qs/paper · 60 Min per subject · +5 / -1 Negative',
          questions: 50,
          marks: 250,
          duration_minutes: 60,
          positive_marks: 5,
          negative_marks: 1,
          negative_label: '-1',
        },
        subjects: [
          { name: 'Languages', question_count: 50, max_marks: 250 },
          { name: 'Domain Subjects', question_count: 50, max_marks: 250 },
          { name: 'General Test', question_count: 60, max_marks: 300 },
        ],
      },
      {
        name: 'GATE',
        slug: 'gate-2026',
        description: 'GATE 2026 (IIT Guwahati) CBT Mock Tests & Previous Papers',
        official_source_url: 'https://gate2026.iitg.ac.in',
        stages_json: ['CBT Exam'],
        pattern_json: {
          summary: '65 Qs · 100 Marks · 180 Min · -1/3 (1M MCQ) & -2/3 (2M MCQ)',
          questions: 65,
          marks: 100,
          duration_minutes: 180,
          positive_marks: 2,
          negative_marks: 0.67,
          negative_label: '-1/3 or -2/3',
        },
        subjects: [
          { name: 'General Aptitude', question_count: 10, max_marks: 15 },
          { name: 'Core Subject & Engineering Mathematics', question_count: 55, max_marks: 85 },
        ],
      },
    ],
  },
];

const UNIVERSITY_CATALOG = [
  {
    name: 'B.A.',
    slug: 'ba',
    short_code: 'BA',
    duration_years: 3,
    total_semesters: 6,
    sort_order: 1,
    semesters: {
      1: ['History', 'Political Science', 'Sociology', 'Economics', 'Geography', 'Hindi', 'English'],
      2: ['History', 'Political Science', 'Sociology', 'Economics', 'Geography', 'Hindi', 'English'],
      3: ['History', 'Political Science', 'Sociology', 'Economics', 'Geography', 'Hindi', 'English'],
      4: ['History', 'Political Science', 'Sociology', 'Economics', 'Geography', 'Hindi', 'English'],
      5: ['History', 'Political Science', 'Sociology', 'Economics', 'Geography', 'Hindi', 'English'],
      6: ['History', 'Political Science', 'Sociology', 'Economics', 'Geography', 'Hindi', 'English'],
    },
  },
  {
    name: 'B.Sc.',
    slug: 'bsc',
    short_code: 'B.Sc.',
    duration_years: 3,
    total_semesters: 6,
    sort_order: 2,
    semesters: {
      1: ['Physics', 'Chemistry', 'Mathematics', 'Botany', 'Zoology', 'Computer Science'],
      2: ['Physics', 'Chemistry', 'Mathematics', 'Botany', 'Zoology', 'Computer Science'],
      3: ['Physics', 'Chemistry', 'Mathematics', 'Botany', 'Zoology', 'Computer Science'],
      4: ['Physics', 'Chemistry', 'Mathematics', 'Botany', 'Zoology', 'Computer Science'],
      5: ['Physics', 'Chemistry', 'Mathematics', 'Botany', 'Zoology', 'Computer Science'],
      6: ['Physics', 'Chemistry', 'Mathematics', 'Botany', 'Zoology', 'Computer Science'],
    },
  },
  {
    name: 'B.C.A.',
    slug: 'bca',
    short_code: 'BCA',
    duration_years: 3,
    total_semesters: 6,
    sort_order: 3,
    semesters: {
      1: ['C Programming', 'Computer Fundamentals', 'Discrete Mathematics', 'Business Communication'],
      2: ['C++ Programming', 'Data Structures', 'Digital Electronics', 'Financial Accounting'],
      3: ['DBMS (Database Management)', 'Operating Systems', 'Computer Architecture', 'Numerical Methods'],
      4: ['Computer Networks', 'Java Programming', 'Software Engineering', 'Web Technologies'],
      5: ['Python Programming', 'Design & Analysis of Algorithms', 'Unix & Shell Programming', 'Cyber Security'],
      6: ['Cloud Computing', 'Artificial Intelligence', 'Data Mining & Warehousing', 'Management Information Systems'],
    },
  },
  {
    name: 'B.Com.',
    slug: 'bcom',
    short_code: 'B.Com.',
    duration_years: 3,
    total_semesters: 6,
    sort_order: 4,
    semesters: {
      1: ['Financial Accounting', 'Business Law', 'Business Economics', 'Business Organization'],
      2: ['Business Management', 'Marketing', 'Financial Accounting II', 'E-Commerce'],
      3: ['Company Law', 'Cost Accounting', 'Business Regulatory Framework', 'Business Statistics'],
      4: ['Income Tax Law & Accounts', 'Entrepreneurship', 'Marketing Management', 'Digital Marketing'],
      5: ['Corporate Accounting', 'Goods & Services Tax (GST)', 'Principles of Insurance', 'Monetary Theory & Banking'],
      6: ['Accounting for Managers', 'Auditing', 'Financial Markets', 'Human Resource Management'],
    },
  },
  {
    name: 'B.B.A.',
    slug: 'bba',
    short_code: 'BBA',
    duration_years: 3,
    total_semesters: 6,
    sort_order: 5,
    semesters: {
      1: ['Principles of Management', 'Business Economics', 'Financial Accounting', 'Business Statistics'],
      2: ['Organizational Behaviour', 'Business Environment', 'Marketing', 'Business Communication'],
      3: ['Cost & Management Accounting', 'Human Resource Management', 'Business Law', 'Operations Management'],
      4: ['Financial Management', 'Research Methodology', 'Consumer Behaviour', 'Management Information Systems'],
      5: ['Strategic Management', 'Entrepreneurship', 'International Business', 'Labour Law'],
      6: ['Corporate Governance & Ethics', 'Project Management', 'Digital Marketing', 'E-Business Strategy'],
    },
  },
];

function ordinalLabel(num) {
  const map = { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 5: '5th', 6: '6th' };
  return map[num] || `${num}th`;
}

async function runBatch(items, fn) {
  return Promise.all(items.map(fn));
}

async function main() {
  const db = createCliSupabase();

  // 1. Load existing tables in parallel so idempotency checks cost zero extra per-row roundtrips
  const [catRes, examRes, examSubRes, courseRes, semRes, uniSubRes] = await Promise.all([
    db.from('exam_categories').select('id, name, slug'),
    db.from('exams').select('id, name, slug'),
    db.from('exam_subjects').select('id, exam_id, slug'),
    db.from('university_courses').select('id, slug'),
    db.from('university_semesters').select('id, course_id, semester_number'),
    db.from('university_subjects').select('id, semester_id, slug'),
  ]);

  for (const r of [catRes, examRes, examSubRes, courseRes, semRes, uniSubRes]) {
    if (r.error) throw new Error(r.error.message);
  }

  const catBySlug = new Map((catRes.data ?? []).map((c) => [c.slug, c]));
  const catByName = new Map((catRes.data ?? []).map((c) => [c.name, c]));
  const examBySlug = new Map((examRes.data ?? []).map((e) => [e.slug, e]));
  const examSubByKey = new Map(
    (examSubRes.data ?? []).map((s) => [`${s.exam_id}::${s.slug}`, s])
  );
  const courseBySlug = new Map((courseRes.data ?? []).map((c) => [c.slug, c]));
  const semByKey = new Map(
    (semRes.data ?? []).map((s) => [`${s.course_id}::${s.semester_number}`, s])
  );
  const uniSubByKey = new Map(
    (uniSubRes.data ?? []).map((s) => [`${s.semester_id}::${s.slug}`, s])
  );

  let categoriesCount = 0;
  let examsCount = 0;
  let examSubjectsCount = 0;
  let coursesCount = 0;
  let semestersCount = 0;
  let universitySubjectsCount = 0;

  // 2. Sync categories
  const categoryIdsBySlug = new Map();
  await runBatch(COMPETITIVE_CATALOG, async (cat) => {
    const existing = catBySlug.get(cat.slug) || catByName.get(cat.name);
    if (existing) {
      const { error } = await db
        .from('exam_categories')
        .update({ name: cat.name, slug: cat.slug, display_order: cat.display_order })
        .eq('id', existing.id);
      if (error) throw new Error(`Category update ${cat.name}: ${error.message}`);
      categoryIdsBySlug.set(cat.slug, existing.id);
    } else {
      const { data, error } = await db
        .from('exam_categories')
        .insert({ name: cat.name, slug: cat.slug, display_order: cat.display_order })
        .select('id')
        .single();
      if (error) throw new Error(`Category insert ${cat.name}: ${error.message}`);
      categoryIdsBySlug.set(cat.slug, data.id);
    }
    categoriesCount += 1;
  });

  // 3. Sync exams
  const examIdsBySlug = new Map();
  const examTasks = [];
  for (const cat of COMPETITIVE_CATALOG) {
    const categoryId = categoryIdsBySlug.get(cat.slug);
    for (const exam of cat.exams) {
      examTasks.push({ categoryId, exam });
    }
  }

  await runBatch(examTasks, async ({ categoryId, exam }) => {
    const candidates = [exam.slug, ...(exam.alternateSlugs || [])];
    const existing = candidates.map((s) => examBySlug.get(s)).find(Boolean);
    const payload = {
      category_id: categoryId,
      name: exam.name,
      description: exam.description,
      is_active: true,
      official_source_url: exam.official_source_url,
      stages_json: exam.stages_json,
      pattern_json: exam.pattern_json,
    };

    if (existing) {
      const { error } = await db.from('exams').update(payload).eq('id', existing.id);
      if (error) throw new Error(`Exam update ${exam.name}: ${error.message}`);
      examIdsBySlug.set(exam.slug, existing.id);
    } else {
      const { data, error } = await db
        .from('exams')
        .insert({ ...payload, slug: exam.slug, syllabus_json: [] })
        .select('id')
        .single();
      if (error) throw new Error(`Exam insert ${exam.name}: ${error.message}`);
      examIdsBySlug.set(exam.slug, data.id);
    }
    examsCount += 1;
  });

  // 4. Sync exam_subjects (batch insert new + update existing in parallel)
  const newExamSubjects = [];
  const updateExamSubjects = [];
  for (const { exam } of examTasks) {
    const examId = examIdsBySlug.get(exam.slug);
    exam.subjects.forEach((subj, idx) => {
      const slug = toSlug(subj.name);
      const row = {
        exam_id: examId,
        name: subj.name,
        slug,
        question_count: subj.question_count,
        max_marks: subj.max_marks,
        sort_order: idx + 1,
      };
      const existing = examSubByKey.get(`${examId}::${slug}`);
      if (existing) updateExamSubjects.push({ id: existing.id, row });
      else newExamSubjects.push(row);
      examSubjectsCount += 1;
    });
  }

  if (newExamSubjects.length > 0) {
    const { error } = await db.from('exam_subjects').insert(newExamSubjects);
    if (error) throw new Error(`exam_subjects insert: ${error.message}`);
  }
  await runBatch(updateExamSubjects, async ({ id, row }) => {
    const { error } = await db.from('exam_subjects').update(row).eq('id', id);
    if (error) throw new Error(`exam_subjects update: ${error.message}`);
  });

  // 5. Sync university_courses
  const courseIdsBySlug = new Map();
  await runBatch(UNIVERSITY_CATALOG, async (course) => {
    const payload = {
      name: course.name,
      slug: course.slug,
      short_code: course.short_code,
      duration_years: course.duration_years,
      total_semesters: course.total_semesters,
      sort_order: course.sort_order,
      is_active: true,
    };
    const existing = courseBySlug.get(course.slug);
    if (existing) {
      const { error } = await db
        .from('university_courses')
        .update(payload)
        .eq('id', existing.id);
      if (error) throw new Error(`Course update ${course.name}: ${error.message}`);
      courseIdsBySlug.set(course.slug, existing.id);
    } else {
      const { data, error } = await db
        .from('university_courses')
        .insert(payload)
        .select('id')
        .single();
      if (error) throw new Error(`Course insert ${course.name}: ${error.message}`);
      courseIdsBySlug.set(course.slug, data.id);
    }
    coursesCount += 1;
  });

  // 6. Sync university_semesters
  const newSemesters = [];
  const updateSemesters = [];
  const semIdsByKey = new Map();
  for (const course of UNIVERSITY_CATALOG) {
    const courseId = courseIdsBySlug.get(course.slug);
    for (let semNum = 1; semNum <= course.total_semesters; semNum += 1) {
      const examMode = semNum % 2 === 0 ? 'mcq' : 'theory';
      const title = `${ordinalLabel(semNum)} Semester (${
        examMode === 'mcq' ? 'MCQ' : 'Theory'
      })`;
      const existing = semByKey.get(`${courseId}::${semNum}`);
      if (existing) {
        updateSemesters.push({ id: existing.id, payload: { exam_mode: examMode, title } });
        semIdsByKey.set(`${course.slug}::${semNum}`, existing.id);
      } else {
        newSemesters.push({
          courseKey: `${course.slug}::${semNum}`,
          row: { course_id: courseId, semester_number: semNum, exam_mode: examMode, title },
        });
      }
      semestersCount += 1;
    }
  }

  if (newSemesters.length > 0) {
    const { data, error } = await db
      .from('university_semesters')
      .insert(newSemesters.map((s) => s.row))
      .select('id, course_id, semester_number');
    if (error) throw new Error(`university_semesters insert: ${error.message}`);
    const slugByCourseId = new Map(
      Array.from(courseIdsBySlug.entries()).map(([slug, id]) => [id, slug])
    );
    (data ?? []).forEach((s) => {
      semIdsByKey.set(`${slugByCourseId.get(s.course_id)}::${s.semester_number}`, s.id);
    });
  }
  await runBatch(updateSemesters, async ({ id, payload }) => {
    const { error } = await db.from('university_semesters').update(payload).eq('id', id);
    if (error) throw new Error(`university_semesters update: ${error.message}`);
  });

  // 7. Sync university_subjects
  const newUniSubjects = [];
  const updateUniSubjects = [];
  for (const course of UNIVERSITY_CATALOG) {
    for (let semNum = 1; semNum <= course.total_semesters; semNum += 1) {
      const semesterId = semIdsByKey.get(`${course.slug}::${semNum}`);
      const subjects = course.semesters[semNum] || [];
      subjects.forEach((name, idx) => {
        const slug = toSlug(name);
        const row = { semester_id: semesterId, name, slug, sort_order: idx + 1 };
        const existing = uniSubByKey.get(`${semesterId}::${slug}`);
        if (existing) updateUniSubjects.push({ id: existing.id, row });
        else newUniSubjects.push(row);
        universitySubjectsCount += 1;
      });
    }
  }

  if (newUniSubjects.length > 0) {
    const { error } = await db.from('university_subjects').insert(newUniSubjects);
    if (error) throw new Error(`university_subjects insert: ${error.message}`);
  }
  await runBatch(updateUniSubjects, async ({ id, row }) => {
    const { error } = await db.from('university_subjects').update(row).eq('id', id);
    if (error) throw new Error(`university_subjects update: ${error.message}`);
  });

  console.log(
    'Seed completed cleanly:',
    JSON.stringify(
      {
        categories: categoriesCount,
        exams: examsCount,
        examSubjects: examSubjectsCount,
        courses: coursesCount,
        semesters: semestersCount,
        universitySubjects: universitySubjectsCount,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
