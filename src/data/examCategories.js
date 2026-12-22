/**
 * Single-source-of-truth 2026 Exam Categories & Sub-Exams data
 * Extracted strictly from ReeMock's 9 official-reference syllabus PDFs.
 * Pure JavaScript — zero TypeScript.
 */

export const EXAM_FILTER_GROUPS = [
  { id: 'all', label: 'All' },
  { id: 'govt-jobs', label: 'Govt Jobs' },
  { id: 'defence-police', label: 'Defence & Police' },
  { id: 'teaching', label: 'Teaching' },
  { id: 'engineering-medical', label: 'Engineering & Medical' },
];

export const EXAM_CATEGORIES = [
  {
    id: 'ssc',
    slug: 'ssc',
    routeHref: '/exams/ssc',
    filterGroup: 'govt-jobs',
    shortCode: 'SSC',
    name: 'SSC Examinations',
    nameHi: 'कर्मचारी चयन आयोग',
    tagline: 'CGL, CHSL, MTS, GD, CPO, Stenographer, JE & Selection Post',
    logoBg: '#FFF7ED',
    logoColor: '#C2410C',
    iconType: 'landmark',
    examCount: 8,
    pdfRef: 'SSC_All_Exams_Latest_Syllabus.pdf',
    subExams: [
      {
        id: 'ssc-cgl',
        name: 'SSC CGL',
        conductingBody: 'SSC',
        stages: 'Tier 1 (Qual.) → Tier 2 (Merit) + DEST',
        questions: 'T1: 100 | T2: 150',
        marks: 'T1: 200 | T2: 450',
        duration: '60m (15m/sec) | T2: 2h30m',
        negativeMarking: '-0.50 (T1) / -1.00 (T2)',
        qualifyingCutoff: 'T1 Qual. • Computer (20Q) & DEST Qual.',
        difficultyLevel: 'Hard',
        alert: 'Revised sectional timers apply in Tier 1 (15 min per section). Paper II Statistics is for JSO post only.',
        subjects: [
          {
            name: 'Quantitative Aptitude / Mathematical Abilities',
            topics: [
              'Whole numbers, decimals, fractions & relationship between numbers',
              'Percentages, ratio & proportion, square roots & averages',
              'Simple & compound interest, profit & loss, discount, partnership, mixture & alligation',
              'Time & distance, time & work',
              'Basic algebraic identities, elementary surds & graphs of linear equations',
              'Triangles & centres, congruence, similarity, circles (chords, tangents), quadrilaterals & regular polygons',
              'Mensuration 2D & 3D (prism, cone, cylinder, sphere, hemisphere, parallelepiped, pyramid)',
              'Trigonometry ratios, degree/radian, identities, complementary angles & heights & distances',
              'Statistical charts (histogram, frequency polygon, bar, pie), mean, median, mode, SD & simple probability',
            ],
          },
          {
            name: 'General Intelligence & Reasoning',
            topics: [
              'Semantic, symbolic/number & figural analogies',
              'Semantic, symbolic/number & figural classification',
              'Number, semantic & figural series',
              'Coding-decoding, word building, numerical & symbolic operations',
              'Venn diagrams, syllogistic reasoning, statement & conclusion, drawing inferences',
              'Blood relations, direction sense, seating arrangement & ranking',
              'Space orientation & visualization, punched hole/pattern folding, embedded figures, mirror/water images',
              'Critical thinking, emotional & social intelligence, indexing, address/date/city matching',
            ],
          },
          {
            name: 'English Language & Comprehension',
            topics: [
              'Spot the error, fill in the blanks & sentence improvement',
              'Active/passive voice & direct/indirect narration',
              'Synonyms, antonyms, homonyms, spelling correction, idioms & phrases, one-word substitution',
              'Para jumbles / shuffling of sentence parts & passages',
              'Cloze passage & reading comprehension passages',
            ],
          },
          {
            name: 'General Awareness',
            topics: [
              'History (Ancient, Medieval, Modern, Freedom Struggle) & Culture & Heritage',
              'Geography (India & World) & India & neighbouring countries',
              'Economic Scene & Basic Economics',
              'General Polity & Indian Constitution',
              'Everyday Physics, Chemistry & Biology, Scientific Research & Environment',
              'Current Affairs (national, international, schemes, awards, sports, books, days) & Static GK',
            ],
          },
          {
            name: 'Computer Knowledge (Tier 2 Qualifying)',
            topics: [
              'CPU, I/O devices, memory, backup, Windows Explorer & keyboard shortcuts',
              'MS Word, MS Excel, MS PowerPoint & Operating Systems',
              'Internet, browsing, downloading/uploading, email management & e-banking',
              'Networking devices, protocols & cyber security (hacking, viruses, worms, Trojan)',
            ],
          },
          {
            name: 'Statistics (Tier 2 Paper II — JSO Only)',
            topics: [
              'Collection, classification & presentation of data',
              'Measures of central tendency, dispersion, moments, skewness & kurtosis',
              'Correlation, regression & Probability theory (Bayes’ theorem)',
              'Binomial, Poisson, Normal & Exponential distributions',
              'Sampling theory, Z/t/Chi-square/F-tests, ANOVA, Time series & Index numbers',
            ],
          },
        ],
      },
      {
        id: 'ssc-chsl',
        name: 'SSC CHSL (10+2)',
        conductingBody: 'SSC',
        stages: 'Tier 1 → Tier 2 → Skill / Typing Test',
        questions: 'T1: 100 | T2: Merit + 15 Comp',
        marks: 'T1: 200',
        duration: '60m (15m/sec)',
        negativeMarking: '-0.50 (T1) / -1.00 (T2)',
        qualifyingCutoff: 'Computer (15Q) & Skill/Typing Qual.',
        difficultyLevel: 'Moderate',
        alert: 'Tier 2 Session II conducts DEO Skill Test or LDC/JSA Typing Test (qualifying only).',
        subjects: [
          {
            name: 'Quantitative Aptitude',
            topics: [
              'Number system (whole numbers, decimals, fractions)',
              'Percentage, ratio & proportion, square roots, averages, SI/CI, profit & loss, discount, partnership, mixture & alligation',
              'Time & distance, time & work',
              'Algebra (identities, surds, linear equations)',
              'Geometry (triangles, centres, congruence, similarity, circle chords & tangents)',
              'Mensuration 2D & 3D, Trigonometry & heights/distances, Statistics & simple probability',
            ],
          },
          {
            name: 'General Intelligence & Reasoning',
            topics: [
              'Verbal & non-verbal analogies, classification & series',
              'Coding-decoding, Venn diagrams, syllogism, blood relations, seating & direction sense',
              'Numerical/symbolic operations, trends, drawing inferences',
              'Space orientation, embedded figures, pattern folding/punching, visual memory & critical thinking',
            ],
          },
          {
            name: 'English Language & Comprehension',
            topics: [
              'Spot the error, fill in the blanks, sentence improvement',
              'Active/passive voice & direct/indirect speech',
              'Synonyms, antonyms, homonyms, spelling check, idioms & one-word substitution',
              'Para jumbles, cloze passage & reading comprehension',
            ],
          },
          {
            name: 'General Awareness & Computer Knowledge',
            topics: [
              'History, Culture, Geography, Economic Scene, General Policy & Constitution',
              'Scientific Research, Current Events, India & neighbouring countries & Static GK',
              'Computer basics, OS, MS Office, internet, email, networking & cybersecurity',
            ],
          },
        ],
      },
      {
        id: 'ssc-mts',
        name: 'SSC MTS & Havaldar',
        conductingBody: 'SSC',
        stages: 'Session 1 (Qual.) → Session 2 (Merit) + PET/PST (Havaldar)',
        questions: 'S1: 40 | S2: 50',
        marks: 'S1: 120 | S2: 150',
        duration: '45m + 45m',
        negativeMarking: '0 (S1) / -1.00 (S2)',
        qualifyingCutoff: 'S1 Qualifying (No Neg.)',
        difficultyLevel: 'Easy',
        alert: 'No algebra, trigonometry, or compound interest in the official MTS syllabus.',
        subjects: [
          {
            name: 'Numerical & Mathematical Ability (Session 1)',
            topics: [
              'Integers, whole numbers, LCM & HCF, decimals, fractions, squares & square roots',
              'Fundamental arithmetic operations & BODMAS',
              'Percentage, ratio & proportion, direct & inverse proportion, averages, simple interest, profit & loss, discount',
              'Time & work, distance & time, basic lines & angles, area & perimeter',
              'Simple graphs & data interpretation',
            ],
          },
          {
            name: 'Reasoning Ability & Problem Solving (Session 1)',
            topics: [
              'Alpha-numeric series, coding-decoding, analogy & direction sense',
              'Similarities & differences (odd one out), jumbling, problem solving & analysis',
              'Non-verbal diagram reasoning, age calculations, calendar & clock',
            ],
          },
          {
            name: 'General Awareness (Session 2 Merit)',
            topics: [
              'Indian History, Freedom Struggle, Geography (rivers, climate, physical features) & Art & Culture',
              'Civics (Constitution basics, Parliament, President, PM), Basic Economics & Budget',
              'Class 10 Physics, Chemistry, Biology, Environmental Studies & national parks',
              'Recent current affairs, books & authors & awards',
            ],
          },
          {
            name: 'English Language & Comprehension (Session 2 Merit)',
            topics: [
              'Basics of English, vocabulary, grammar & sentence structure',
              'Synonyms, antonyms, spot the error, fill in the blanks & mis-spelt words',
              'Idioms & phrases, one-word substitution, sentence improvement & simple RC',
            ],
          },
        ],
      },
      {
        id: 'ssc-gd',
        name: 'SSC GD Constable',
        conductingBody: 'SSC',
        stages: 'CBT → PET / PST → Medical',
        questions: '80 Qs',
        marks: '160 M',
        duration: '60m (no sec. timer)',
        negativeMarking: '-0.25',
        qualifyingCutoff: 'PET: 5 km/24m (M), 1.6 km/8.5m (F)',
        difficultyLevel: 'Easy',
        alert: 'Candidates choose either English or Hindi as the 4th section (20 Qs).',
        subjects: [
          {
            name: 'General Intelligence & Reasoning',
            topics: [
              'Analogy, similarities & differences, spatial visualization & visual memory',
              'Blood relations, direction sense, coding-decoding, series & arithmetical reasoning',
              'Figural classification, odd one out, syllogism, puzzles, seating arrangement',
              'Mirror/water images, paper folding & cutting',
            ],
          },
          {
            name: 'General Knowledge & Awareness',
            topics: [
              'History (Ancient, Medieval, Modern, Freedom Movement) & Geography (India & World)',
              'Indian Polity & Constitution, Basic Economy & Budget',
              'General Science (Physics, Chemistry, Biology), Environment & Culture',
              'Sports, Awards, Current Affairs (6–8 months) & Static GK',
            ],
          },
          {
            name: 'Elementary Mathematics',
            topics: [
              'Number system, decimals, fractions, LCM & HCF, simplification',
              'Percentage, ratio & proportion, average, profit & loss, discount',
              'Simple & compound interest, time & work, time & distance',
              'Mensuration (2D/3D), basic algebra, geometry & data interpretation',
            ],
          },
          {
            name: 'English or Hindi (Optional Choice)',
            topics: [
              'English: RC, grammar, vocabulary, synonyms/antonyms, error spotting, cloze test, idioms, voice & narration',
              'Hindi: संधि, उपसर्ग एवं प्रत्यय, पर्यायवाची, विलोम, मुहावरे एवं लोकोक्तियाँ, शब्द/वाक्य शुद्धि',
              'Hindi: अनेकार्थक शब्द, वाक्यांश के लिए एक शब्द, समास, क्रिया एवं काल, गद्यांश',
            ],
          },
        ],
      },
      {
        id: 'ssc-cpo',
        name: 'SSC CPO (SI)',
        conductingBody: 'SSC',
        stages: 'Paper 1 → PET / PST → Paper 2',
        questions: 'P1: 100 | P2: 160',
        marks: 'P1: 100 | P2: 320',
        duration: 'P1: 60m | P2: 120m',
        negativeMarking: '-0.25 (P1) / -0.50 (P2)',
        qualifyingCutoff: 'PET: 1.6 km run, jumps & shot put',
        difficultyLevel: 'Hard',
        alert: 'English carries 100 Qs / 200 Marks (62.5% weightage) inside Paper 2.',
        subjects: [
          {
            name: 'General Intelligence & Reasoning',
            topics: [
              'Analogy, classification & series (semantic, symbolic/number, figural)',
              'Word building, coding-decoding, numerical/symbolic operations, roll number classification',
              'Indexing, address/date/city matching, Venn diagrams, syllogism & drawing inferences',
              'Blood relations, arithmetical reasoning, space visualization, punched hole, embedded figures',
            ],
          },
          {
            name: 'Quantitative Aptitude',
            topics: [
              'Whole numbers, decimals, fractions, percentages, ratio & proportion, square roots & averages',
              'Interest, profit & loss, discount, partnership, mixture & alligation, time & work/distance',
              'Algebra (identities, surds, linear graphs), Geometry (triangles, circles, chords, tangents)',
              'Mensuration 2D/3D, Trigonometry, heights/distances & Data Interpretation',
            ],
          },
          {
            name: 'General Knowledge & Awareness',
            topics: [
              'Current events, Indian History & Culture, Geography (India & World)',
              'Economic Scene, General Polity & Indian Constitution',
              'Scientific Research, Everyday Science, Environment, Sports, Awards & Books',
            ],
          },
          {
            name: 'English Language & Comprehension (High Weight in P2)',
            topics: [
              'Error recognition, fill in the blanks, vocabulary, spellings & sentence structure',
              'Synonyms, antonyms, idioms & phrases, one-word substitution',
              'Active/passive voice, narration, para jumbles, cloze tests & reading comprehension',
            ],
          },
        ],
      },
      {
        id: 'ssc-steno',
        name: 'SSC Stenographer (Gr C & D)',
        conductingBody: 'SSC',
        stages: 'CBT → Shorthand Skill Test',
        questions: '200 Qs',
        marks: '200 M',
        duration: '120m',
        negativeMarking: '-0.25',
        qualifyingCutoff: 'Shorthand: C 100 WPM / D 80 WPM',
        difficultyLevel: 'Moderate',
        alert: 'No Mathematics section. English alone carries 50% (100 Qs / 100 Marks).',
        subjects: [
          {
            name: 'English Language & Comprehension (50%)',
            topics: [
              'Error spotting, fill in the blanks & sentence improvement',
              'Direct & indirect speech, active & passive voice',
              'Para jumbles, vocabulary, synonyms, antonyms, idioms & one-word substitution',
              'Spellings, cloze test & reading comprehension',
            ],
          },
          {
            name: 'General Intelligence & Reasoning (25%)',
            topics: [
              'Word/number/alphabet analogy, odd one out & group classification',
              'Letter/number/matrix coding-decoding & missing term/alphabet series',
              'Blood relations, space visualization, decision making & visual memory',
            ],
          },
          {
            name: 'General Awareness (25%)',
            topics: [
              'Indian & World History, Geography, Indian Polity & Constitution',
              'Economics, General Science, Environment & Culture',
              'Current Affairs & Static GK',
            ],
          },
        ],
      },
      {
        id: 'ssc-je',
        name: 'SSC JE (Civil / Elec / Mech)',
        conductingBody: 'SSC',
        stages: 'Paper 1 (CBT) → Paper 2 (Branch CBT)',
        questions: 'P1: 200 | P2: Tech CBT',
        marks: 'P1: 200 | P2: 300',
        duration: 'P1: 120m',
        negativeMarking: '-0.25 (P1) / -1 (P2)*',
        qualifyingCutoff: 'As per notice (Branch-wise)',
        difficultyLevel: 'Hard',
        alert: 'Verify exact Paper 1 & Paper 2 negative marking in the active SSC JE notification.',
        subjects: [
          {
            name: 'Paper 1 Non-Tech (Reasoning 50 + GA 50)',
            topics: [
              'Analogies, similarities, spatial visualization, problem solving, decision making, series & coding-decoding',
              'History, culture, geography, economy, polity, scientific research & current events',
            ],
          },
          {
            name: 'Civil & Structural Engineering',
            topics: [
              'Building materials, estimating/costing & valuation, Surveying (theodolite, levelling, contouring)',
              'Soil mechanics, Hydraulics & fluid mechanics, Irrigation & hydrology',
              'Transportation & Environmental engineering, Theory of structures, Concrete, RCC & Steel design',
            ],
          },
          {
            name: 'Electrical Engineering',
            topics: [
              'Basic concepts, circuit laws, magnetic circuits, AC fundamentals & resonance',
              'Measurement & instruments, DC machines, transformers, induction & synchronous motors',
              'Generation, transmission & distribution, estimation/costing, utilization & basic electronics',
            ],
          },
          {
            name: 'Mechanical Engineering',
            topics: [
              'Theory of machines & machine design, Engineering mechanics & Strength of materials',
              'Thermodynamics (1st/2nd laws, Rankine cycle, boilers), IC engines (Otto/Diesel)',
              'Air compressors, refrigeration, fluid mechanics, hydraulic machinery & production engineering',
            ],
          },
        ],
      },
      {
        id: 'ssc-selection-post',
        name: 'SSC Selection Post (Ph XIII/XIV)',
        conductingBody: 'SSC',
        stages: 'Single CBT → Scrutiny / Skill Test',
        questions: '100 Qs',
        marks: '200 M',
        duration: '60m (15m/sec)',
        negativeMarking: '-0.50',
        qualifyingCutoff: 'Post-level (10th / 12th / Grad)',
        difficultyLevel: 'Moderate',
        alert: 'Single 4-part CBT with 15 min/section timer. Depth scales by Matric, 10+2, or Graduation post.',
        subjects: [
          {
            name: 'Matriculation (10th Level)',
            topics: [
              'Non-verbal reasoning, series, visual memory & relationships',
              'Basic arithmetic (number system, %, ratio, average, interest, profit/loss, mensuration, tables)',
              'Basic English grammar, vocabulary & school-level GA / current events',
            ],
          },
          {
            name: 'Higher Secondary (10+2 Level)',
            topics: [
              'Verbal & non-verbal reasoning (space orientation, Venn, punched hole, classification)',
              'Arithmetic + basic Algebra, Geometry, Mensuration, Trigonometry & charts',
              'English grammar, comprehension, Indian polity, history, geography & everyday science',
            ],
          },
          {
            name: 'Graduation & Above Level',
            topics: [
              'Full CGL-equivalent Reasoning (coding-decoding, syllogism, analytical & spatial)',
              'Quantitative Aptitude (full arithmetic, algebra, geometry, mensuration, trigonometry, DI)',
              'English Language & Comprehension + General Awareness',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'banking',
    slug: 'banking',
    routeHref: '/exams/banking',
    filterGroup: 'govt-jobs',
    shortCode: 'IBPS',
    name: 'Banking & Regulatory',
    nameHi: 'बैंकिंग एवं नियामक परीक्षाएँ',
    tagline: 'IBPS PO/Clerk, RRB PO/Clerk, SBI PO/Clerk, RBI Grade B & NABARD',
    logoBg: '#EFF6FF',
    logoColor: '#1D4ED8',
    iconType: 'building',
    examCount: 8,
    pdfRef: 'Banking_Complete_Deep_Guide_2026.pdf',
    subExams: [
      {
        id: 'ibps-po',
        name: 'IBPS PO (CRP PO/MT-XVI)',
        conductingBody: 'IBPS',
        stages: 'Prelims → Mains (Obj+Desc) → Personality Test → Interview',
        questions: 'Pre: 100 | Mains: 170',
        marks: 'Pre: 100 | Mains: 200+25',
        duration: 'Pre: 60m | Mains: 160m+30m',
        negativeMarking: '-1/4th (0.25)',
        qualifyingCutoff: 'Sectional + overall cut-offs (80:20 merit)',
        difficultyLevel: 'Hard',
        alert: '2026 CRP XVI: Prelims gives 40M to Reasoning (35Q) & 30M to Quant (35Q); mandatory non-qualifying Personality Test added before Interview.',
        subjects: [
          {
            name: 'Quantitative Aptitude & Data Interpretation',
            topics: [
              'Simplification, Approximation, Number Series (Missing & Wrong) & Quadratic Equations',
              'Percentage, Ratio, Average, Ages, Partnership, Profit/Loss, SI/CI, Mixture, Time & Work, TSD, Mensuration, P&C, Probability',
              'Tabular/Bar/Line/Pie/Radar/Missing DI, Caselets, Quantity I/II & Data Sufficiency',
            ],
          },
          {
            name: 'Reasoning Ability & Computer Aptitude',
            topics: [
              'Linear/Circular/Square/Floor & Flat/Box/Scheduling/Multi-variable Puzzles',
              'Syllogism (Only a few, Coded, Reverse), Inequalities, Chinese/Binary Coding, Blood Relations, Directions',
              'Machine Input-Output, Data Sufficiency & Critical Reasoning (Assumption, Inference, Course of Action)',
            ],
          },
          {
            name: 'English Language & Descriptive',
            topics: [
              'Reading Comprehension (Editorial/Inference), Cloze Test, Error Spotting, Phrase Replacement',
              'Para Jumbles, Match-the-Column, Word Swap, Sentence Connectors/Starters & Para Summary',
              'Descriptive (25M/30m): Essay & Formal/Informal Letter / Email',
            ],
          },
          {
            name: 'General, Banking & Financial Awareness',
            topics: [
              'RBI Monetary Policy (Repo, SDF, MSF, CRR, SLR), Inflation (CPI/WPI), Basel Norms & NPAs',
              'Financial Markets, Regulators (SEBI, IRDAI, PFRDA, NABARD, SIDBI), Digital Banking (UPI, CBDC, NEFT/RTGS)',
              'Last 6–8 months Current Affairs, Union Budget, Economic Survey, Schemes & RBI Circulars',
            ],
          },
        ],
      },
      {
        id: 'ibps-clerk',
        name: 'IBPS Clerk (CRP CSA-XVI)',
        conductingBody: 'IBPS',
        stages: 'Prelims → Mains → LLPT (No Interview)',
        questions: 'Pre: 100 | Mains: 160',
        marks: 'Pre: 100 | Mains: 200',
        duration: 'Pre: 60m | Mains: 125m',
        negativeMarking: '-1/4th (0.25)',
        qualifyingCutoff: 'Normalized Mains Merit + Local Language (LLPT)',
        difficultyLevel: 'Moderate',
        alert: 'Revised 2026 Mains: 160Q / 200M / 125m with 4 locked timers (GA 20m, Eng/Reas/Quant 35m each). No interview.',
        subjects: [
          {
            name: 'Quantitative Aptitude',
            topics: [
              'Speed Maths: Simplification, Approximation, Missing/Wrong Series & Quadratic Equations',
              'Arithmetic: %, Ratio, Average, Profit/Loss, SI/CI, Boats, Trains, Mixture, Time & Work, Mensuration',
              'Bar/Line/Pie/Tabular DI, Caselets & Quantity Comparison',
            ],
          },
          {
            name: 'Reasoning Ability',
            topics: [
              '1–2 variable Linear/Circular/Floor/Box/Month Puzzles',
              'Direct Syllogism, Inequalities, Alphanumeric Series, Blood Relations, Directions, Order & Ranking',
              'Chinese Coding, Data Sufficiency & basic Critical Reasoning',
            ],
          },
          {
            name: 'English Language',
            topics: [
              'Reading Comprehension, Cloze Test, Error Spotting, Word Swap & Misspelt Words',
              'Fill in the Blanks, Para Jumbles, Phrase Replacement & Match-the-Column',
            ],
          },
          {
            name: 'General & Financial Awareness',
            topics: [
              'Last 6 months Current Affairs, Appointments, Awards, Sports & Static GK',
              'Indian Banking Structure, RBI rates, Digital Banking & Govt Schemes',
            ],
          },
        ],
      },
      {
        id: 'ibps-rrb-po',
        name: 'IBPS RRB PO (Scale I)',
        conductingBody: 'IBPS',
        stages: 'Prelims → Mains → Interview',
        questions: 'Pre: 80 | Mains: 200',
        marks: 'Pre: 80 | Mains: 200',
        duration: 'Pre: 45m | Mains: 120m',
        negativeMarking: '-1/4th (0.25)',
        qualifyingCutoff: 'Sectional + state-wise cut-off',
        difficultyLevel: 'Moderate',
        alert: 'No English in Prelims. Mains lets candidates choose English OR Hindi Language.',
        subjects: [
          {
            name: 'Reasoning Ability',
            topics: [
              'Linear/Circular/Floor/Box/Scheduling Puzzles & Seating Arrangements',
              'Syllogism, Inequalities, Coding-Decoding, Blood Relations, Directions, Order & Ranking',
              'Alphanumeric Series, Input-Output & Critical Reasoning (Mains)',
            ],
          },
          {
            name: 'Quantitative Aptitude & DI',
            topics: [
              'Simplification, Approximation, Number Series, Quadratic Equations',
              'Arithmetic (%, Ratio, Profit/Loss, SI/CI, Time & Work, TSD, Boats, Mixture, Probability)',
              'Tabular, Bar/Line/Pie DI, Caselets & Data Sufficiency',
            ],
          },
          {
            name: 'English OR Hindi Language (Mains Choice)',
            topics: [
              'English: RC, Cloze Test, Error Spotting, Para Jumbles, Phrase Replacement, Vocabulary',
              'Hindi: अपठित गद्यांश, वाक्य शुद्धि, रिक्त स्थान (Cloze), पर्यायवाची/विलोम, मुहावरे, वर्तनी शुद्धि',
            ],
          },
          {
            name: 'General Awareness & Computer Knowledge',
            topics: [
              'Financial/Banking Awareness, RRBs, RBI policies, Rural schemes & 6–8 months CA',
              'Computer Hardware/Software, OS, MS Office, Networking, OSI, DBMS & Cyber Security',
            ],
          },
        ],
      },
      {
        id: 'ibps-rrb-clerk',
        name: 'IBPS RRB Clerk (Office Asst.)',
        conductingBody: 'IBPS',
        stages: 'Prelims → Mains (No Interview)',
        questions: 'Pre: 80 | Mains: 200',
        marks: 'Pre: 80 | Mains: 200',
        duration: 'Pre: 45m | Mains: 120m',
        negativeMarking: '-1/4th (0.25)',
        qualifyingCutoff: 'Speed-heavy state-wise cut-off',
        difficultyLevel: 'Easy',
        alert: 'No English in Prelims and no Interview. Mains offers English OR Hindi choice.',
        subjects: [
          {
            name: 'Reasoning Ability',
            topics: [
              'Direct Syllogism, Inequalities, Alphanumeric/Symbol Series, Chinese Coding',
              'Single/Double-variable Linear, Circular, Floor & Box Puzzles',
              'Blood Relations, Direction Sense & Order/Ranking',
            ],
          },
          {
            name: 'Numerical Ability',
            topics: [
              'Direct Simplification (10–15Q), Missing/Wrong Number Series, Quadratic Equations',
              'Basic Arithmetic & 1-layer Bar/Line/Table DI',
            ],
          },
          {
            name: 'English OR Hindi Language (Mains Choice)',
            topics: [
              'English: Story RC, Cloze Test, Error Spotting, Word Swap & Fillers',
              'Hindi: अपठित गद्यांश, रिक्त स्थान, वाक्य शुद्धि, पर्यायवाची/विलोम, मुहावरे एवं वर्तनी',
            ],
          },
          {
            name: 'General Awareness & Computer Knowledge',
            topics: [
              'Current Affairs (last 6 months), Static GK, Banking terms & Govt schemes',
              'Computer basics, Memory Units, Logic Gates, MS Office shortcuts & Internet safety',
            ],
          },
        ],
      },
      {
        id: 'sbi-po',
        name: 'SBI PO',
        conductingBody: 'SBI',
        stages: 'Prelims → Mains (Obj+Desc) → Psychometric + GE + PI',
        questions: 'Pre: 100 | Mains: 170+3 Desc',
        marks: 'Pre: 100 | Mains: 230',
        duration: 'Pre: 60m | Mains: 210m',
        negativeMarking: '-1/4th (0.25)',
        qualifyingCutoff: 'No sectional cut-off in Prelims',
        difficultyLevel: 'Hard',
        alert: 'No sectional cut-off in Prelims. Toughest commercial-bank Mains with 30M/30m Descriptive (Email, Report, Précis).',
        subjects: [
          {
            name: 'Data Analysis & Quantitative Aptitude',
            topics: [
              'Variable-based Arithmetic (x, y), Quantity I/II/III & 3-statement Data Sufficiency',
              'Missing-data Caselet DI, Radar/Funnel/Scatter DI & Probability-based DI',
              'Number Series, Quadratic Equations & Speed Maths',
            ],
          },
          {
            name: 'Reasoning Ability & Computer Aptitude',
            topics: [
              '3-variable Floor+Flat+Age Puzzles & Blood-Relation-integrated seating',
              'Numeric/binary shift Machine Input-Output & Coded Syllogism/Inequalities',
              'Heavy Critical Reasoning (Assumption, Inference, Course of Action, Arguments)',
            ],
          },
          {
            name: 'English Language & Descriptive',
            topics: [
              'Dense Economic/Finance RC, Multiple-error detection, Sentence Connectors & Starters',
              'Contextual Tone/Inference, Para Summary & Completion',
              'Descriptive (30M/30m): Email, Report & Situation Analysis / Précis',
            ],
          },
          {
            name: 'General, Economy & Banking Awareness',
            topics: [
              'Deep RBI Circulars, Monetary/Fiscal Policy, Basel III & Financial Stability Report',
              'Union Budget, Economic Survey, Govt schemes & last 6–8 months CA',
            ],
          },
        ],
      },
      {
        id: 'sbi-clerk',
        name: 'SBI Clerk (Jr. Associate)',
        conductingBody: 'SBI',
        stages: 'Prelims → Mains → LPT (No Interview)',
        questions: 'Pre: 100 | Mains: 190',
        marks: 'Pre: 100 | Mains: 200',
        duration: 'Pre: 60m | Mains: 160m',
        negativeMarking: '-1/4th (0.25)',
        qualifyingCutoff: 'No sectional cut-off; LPT mandatory',
        difficultyLevel: 'Moderate',
        alert: 'No sectional cut-off and no interview. Tougher GA & DI than IBPS Clerk.',
        subjects: [
          {
            name: 'Quantitative Aptitude',
            topics: [
              'Simplification, Approximation, Missing/Wrong Series & Quadratic Equations',
              'Arithmetic, Caselets, 2-layer DI & Quantity Comparison',
            ],
          },
          {
            name: 'Reasoning Ability',
            topics: [
              'Floor/Box/Linear/Circular Puzzles & Coded Blood Relations',
              'Syllogism, Inequalities, Coding-Decoding, Directions & Order/Ranking',
            ],
          },
          {
            name: 'English Language',
            topics: [
              'RC, Cloze Test, Error Spotting, Word Swap, Phrase Replacement & Para Jumbles',
            ],
          },
          {
            name: 'General & Financial Awareness',
            topics: [
              'Banking & Financial Awareness, RBI updates, Govt Schemes & 6–8 months CA',
            ],
          },
        ],
      },
      {
        id: 'rbi-grade-b',
        name: 'RBI Grade B (General)',
        conductingBody: 'RBI',
        stages: 'Phase 1 (Qual.) → Phase 2 (3 Papers) → Interview (75M)',
        questions: 'P1: 200 | P2: Obj+Desc',
        marks: 'P1: 200 | P2: 300',
        duration: 'P1: 120m | P2: 330m',
        negativeMarking: '-1/4th (-0.25 on 1M, -0.50 on 2M)',
        qualifyingCutoff: 'Phase 2 + Int (375M Final Merit)',
        difficultyLevel: 'Hard',
        alert: 'Phase I carries 80M GA out of 200M. Phase II combines 50% Obj + 50% Descriptive (zero neg. on desc.).',
        subjects: [
          {
            name: 'Phase 1: GA, Reasoning, English & Quant',
            topics: [
              'GA (80M, 25m): Deep CA, RBI reports, Financial Stability Report, Budget, Govt Schemes',
              'Reasoning (60M, 45m), English (30M, 25m) & Quant (30M, 25m) with locked sectional timers',
            ],
          },
          {
            name: 'Phase 2 Paper I: Economic & Social Issues (ESI)',
            topics: [
              'Macroeconomics (GDP/GNP, Inflation, Monetary & Fiscal Policy), Sustainable Development',
              'Growth & Poverty, Balance of Payments, WTO/IMF/World Bank & Social Sector Initiatives',
            ],
          },
          {
            name: 'Phase 2 Paper II: English (Writing Skills)',
            topics: [
              '3 Descriptive Tasks (90m, no neg. marking): Essay, Précis Writing & Reading Comprehension',
            ],
          },
          {
            name: 'Phase 2 Paper III: Finance & Management (FM)',
            topics: [
              'Financial Systems, Regulators, Derivatives, Corporate Governance, Union Budget & Basel Norms',
              'Management: Motivation, Leadership, Communication Theories & Organizational Ethics',
            ],
          },
        ],
      },
      {
        id: 'nabard-grade-a',
        name: 'NABARD Grade A (RDBS)',
        conductingBody: 'NABARD',
        stages: 'Phase 1 → Phase 2 → Psychometric → Interview (50M)',
        questions: 'P1: 200 | P2: Desc + 30 Obj',
        marks: 'P1: 200 | P2: 200',
        duration: 'P1: 120m | P2: 210m',
        negativeMarking: '-1/4th (0.25)',
        qualifyingCutoff: 'P1: 5 qual. (100M) + 3 merit (100M)',
        difficultyLevel: 'Hard',
        alert: 'No sectional timing in Phase 1. Only GA, ESI & ARD (100M) count for the Phase 1 merit shortlist.',
        subjects: [
          {
            name: 'Phase 1 Qualifying Sections (100M)',
            topics: [
              'Reasoning Ability, English Language, Quantitative Aptitude',
              'Computer Knowledge & Decision Making',
            ],
          },
          {
            name: 'General Awareness, ESI & ARD (Merit)',
            topics: [
              'Economic & Social Issues: Rural India, Growth, Poverty, Monetary/Fiscal policy & Govt Schemes',
              'ARD: Soil & Water Conservation, Agronomy, Horticulture, Animal Husbandry, Fisheries & Rural Credit',
            ],
          },
          {
            name: 'Phase 2 Descriptive English & ESI/ARD',
            topics: [
              'Paper I (100M/90m): Essay, Précis & RC',
              'Paper II (100M/120m): 30 Obj Qs (50M/30m, -1/4th) + 4 Desc Qs (50M/90m, EN/HI typing)',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'railway',
    slug: 'railway',
    routeHref: '/exams/railways',
    filterGroup: 'govt-jobs',
    shortCode: 'RRB',
    name: 'Railways (RRB / RPF / RRC)',
    nameHi: 'भारतीय रेलवे भर्ती परीक्षाएँ',
    tagline: 'NTPC, ALP, Technician, JE, Group D, RPF SI/Constable & Paramedical',
    logoBg: '#F0FDF4',
    logoColor: '#15803D',
    iconType: 'train',
    examCount: 8,
    pdfRef: 'Railway_All_Exams_Latest_Syllabus.pdf',
    subExams: [
      {
        id: 'rrb-ntpc',
        name: 'RRB NTPC (Grad & UG)',
        conductingBody: 'RRB',
        stages: 'CBT 1 → CBT 2 → DV & Medical*',
        questions: 'CBT1: 100 | CBT2: 120',
        marks: 'CBT1: 100 | CBT2: 120',
        duration: '90m each',
        negativeMarking: '-1/3rd (-0.33)',
        qualifyingCutoff: 'UR/EWS 40% | OBC/SC 30% | ST 25%',
        difficultyLevel: 'Moderate',
        alert: 'No English section in any RRB CBT. Verify post-wise Typing Skill / CBAT requirement in your CEN.',
        subjects: [
          {
            name: 'Mathematics (CBT1: 30 | CBT2: 35)',
            topics: [
              'Number System, Decimals, Fractions, Simplification, BODMAS, LCM & HCF',
              'Ratio, Percentage, Mensuration 2D/3D, Time & Work, Pipes, TSD, Boats, Trains, SI/CI, Profit/Loss',
              'Elementary Algebra, Geometry, Trigonometry, Elementary Statistics & DI',
            ],
          },
          {
            name: 'General Intelligence & Reasoning (CBT1: 30 | CBT2: 35)',
            topics: [
              'Analogies, Number/Alphabet Series, Coding-Decoding, Mathematical Operations, Jumbling',
              'Blood Relations, Syllogism, Venn Diagrams, Puzzles & Seating Arrangement',
              'Data Sufficiency, Statement & Conclusion, Course of Action, Decision Making & Maps/Graphs',
            ],
          },
          {
            name: 'General Awareness (CBT1: 40 | CBT2: 50)',
            topics: [
              'Current Events, Games & Sports, Art & Culture, Monuments & Indian Literature',
              '10th CBSE General Science, History & Freedom Struggle, India/World Geography & Polity',
              'Space & Nuclear Programmes, UN Organizations, Environment, Computers, Transport & Flagship Schemes',
            ],
          },
        ],
      },
      {
        id: 'rrb-alp',
        name: 'RRB ALP (CEN 01/2026)',
        conductingBody: 'RRB',
        stages: 'CBT 1 → CBT 2 (A+B) → CBAT (50%)',
        questions: 'CBT1: 75 | CBT2: 175',
        marks: 'CBT1: 75 | CBT2: 175',
        duration: '60m / 150m',
        negativeMarking: '-1/3rd (CBAT: 0)',
        qualifyingCutoff: 'CBAT T-score ≥ 42 per battery',
        difficultyLevel: 'Hard',
        alert: 'CEN 01/2026 Revision: General Awareness removed from CBT 1; Final merit changed to 50% CBT 2 Part A + 50% CBAT.',
        subjects: [
          {
            name: 'Mathematics & Mental Ability',
            topics: [
              'Number System, BODMAS, LCM/HCF, Ratio, %, Mensuration, TSD, SI/CI, Algebra, Geometry, Trig & Stats',
              'Analogies, Series, Coding-Decoding, Syllogism, Venn Diagram, DI & Sufficiency, Directions & Statement-Arguments',
            ],
          },
          {
            name: 'General Science (CBT 1)',
            topics: [
              '10th CBSE Physics, Chemistry & Life Sciences',
            ],
          },
          {
            name: 'Basic Science & Engineering (CBT 2 Part A)',
            topics: [
              'Engineering Drawing (Projections, Views, Instruments, Symbols)',
              'Units & Measurements, Mass/Weight/Density, Work/Power/Energy, Heat & Temperature, Basic Electricity',
              'Levers & Simple Machines, Occupational Safety & Health, Environment Education & IT Literacy',
            ],
          },
          {
            name: 'Relevant Trade (CBT 2 Part B Qualifying) & CBAT',
            topics: [
              'Electrical, Electronics, Mechanical / Automobile ITI/Diploma trade syllabus',
              'CBAT: Memory, Attention, Depth/Distance, Speed & Accuracy (5 batteries)',
            ],
          },
        ],
      },
      {
        id: 'rrb-technician',
        name: 'RRB Technician (Gr I & III)',
        conductingBody: 'RRB',
        stages: 'Single CBT → DV & Medical',
        questions: '100 Qs',
        marks: '100 M',
        duration: '90m',
        negativeMarking: '-1/3rd (-0.33)',
        qualifyingCutoff: 'UR/EWS 40% | OBC/SC 30% | ST 25%',
        difficultyLevel: 'Moderate',
        alert: 'Grade I Signal focuses on Basic Science & Engg. (35M) + Computers (20M); Grade III puts 40M on 10th-level Science.',
        subjects: [
          {
            name: 'Basic Science & Engineering / General Science',
            topics: [
              'Gr I: Physics Fundamentals, Electricity & Magnetism, Electronics, Measurements, CRO, LCD/LED, Transducers',
              'Gr III: 10th Standard Physics, Chemistry & Life Sciences (40M)',
            ],
          },
          {
            name: 'Computer Applications (Gr I — 20M)',
            topics: [
              'Computer Architecture, I/O & Storage, Networking, OS (Windows/Unix/Linux), MS Office, Internet & Viruses',
            ],
          },
          {
            name: 'Mathematics, Reasoning & GA',
            topics: [
              'Quadratic Eqs, AP, Coordinate Geo, Trig, Surface Areas/Volumes, Sets, Statistics & Arithmetic',
              'Standard RRB Reasoning & 10M Current Affairs / Geography / History / Polity',
            ],
          },
        ],
      },
      {
        id: 'rrb-je',
        name: 'RRB JE / DMS / CMA',
        conductingBody: 'RRB',
        stages: 'CBT 1 (Qual.) → CBT 2 (Merit) → DV & Med.',
        questions: 'CBT1: 100 | CBT2: 150',
        marks: 'CBT1: 100 | CBT2: 150',
        duration: '90m / 120m',
        negativeMarking: '-1/3rd (-0.33)',
        qualifyingCutoff: 'UR/EWS 40% | OBC/SC 30% | ST 25%',
        difficultyLevel: 'Hard',
        alert: 'CBT 2 devotes 100 of 150 marks exclusively to branch-specific Technical Abilities.',
        subjects: [
          {
            name: 'CBT 2 Non-Tech (50M)',
            topics: [
              'General Awareness (15M), 10th Physics & Chemistry (15M)',
              'Computer Applications (10M) & Environment & Pollution Control (10M)',
            ],
          },
          {
            name: 'Civil Engineering Core (100M)',
            topics: [
              'Building Construction, Concrete Tech, Surveying, Hydrology/Irrigation, Soil Mechanics, Hydraulics',
              'Mechanics & Theory of Structures, RCC & Steel Design, Transportation, Environmental & Estimating',
            ],
          },
          {
            name: 'Electrical & Electronics Core (100M)',
            topics: [
              'Electrical: Circuits, Magnetic Circuits, AC, Measurements, Machines, Gen/Trans/Dist, Basic Electronics',
              'Electronics: Devices, Digital Electronics, Linear ICs, Microprocessors, Comm., Networks & Programming',
            ],
          },
          {
            name: 'Mechanical & Allied Core (100M)',
            topics: [
              'Engineering Mechanics, Material Science, SOM, Machining, Welding, Metrology',
              'Fluid Mechanics & Machinery, Industrial Management & Thermal Engineering (Boilers, IC Engines, RAC)',
            ],
          },
        ],
      },
      {
        id: 'rrb-group-d',
        name: 'RRB Group D (Level 1)',
        conductingBody: 'RRC / RRB',
        stages: 'CBT → PET (Qual.) → DV & Medical',
        questions: '100 Qs',
        marks: '100 M',
        duration: '90m',
        negativeMarking: '-1/3rd (-0.33)',
        qualifyingCutoff: 'UR/EWS 40% | OBC/SC 30% | ST 25%',
        difficultyLevel: 'Easy',
        alert: 'PET: Weight carry (35kg M / 20kg F for 100m in 2m) + 1000m run (4m15s M / 5m40s F).',
        subjects: [
          {
            name: 'General Intelligence & Reasoning (30M)',
            topics: [
              'Analogies, Series, Coding-Decoding, Mathematical Operations, Relationships, Syllogism, Venn & DI',
            ],
          },
          {
            name: 'General Science (25M)',
            topics: [
              '10th CBSE Physics, Chemistry & Life Sciences (Force, Light, Electricity, Periodic Table, Human Body, Diseases)',
            ],
          },
          {
            name: 'Mathematics (25M)',
            topics: [
              'Number System, BODMAS, LCM/HCF, Ratio, %, Mensuration, TSD, SI/CI, Profit/Loss, Algebra, Geo & Stats',
            ],
          },
          {
            name: 'General Awareness & CA (20M)',
            topics: [
              'Last 6–8 months Current Affairs, Sci-Tech, Sports, Culture, Polity, History, Geography & Awards',
            ],
          },
        ],
      },
      {
        id: 'rpf-si-constable',
        name: 'RPF SI & Constable',
        conductingBody: 'RPF / RRB',
        stages: 'CBT → PET / PMT → DV',
        questions: '120 Qs',
        marks: '120 M',
        duration: '90m',
        negativeMarking: '-1/3rd (-0.33)',
        qualifyingCutoff: 'UR/EWS/OBC 35% | SC/ST 30%',
        difficultyLevel: 'Moderate',
        alert: 'No English section. Constable Male 1600m run is 5m 45s (SI: 6m 30s). Future notices may revise height norms.',
        subjects: [
          {
            name: 'General Awareness (50M)',
            topics: [
              'Current Affairs, Indian History & Freedom Struggle, Art & Culture, Geography',
              'Indian Economy, Polity, Constitution, Sports, General Science & Environment',
            ],
          },
          {
            name: 'Basic Arithmetic (35M)',
            topics: [
              'Number System, Decimals/Fractions, %, Ratio, Averages, SI/CI, Profit/Loss, Discount, DI, Mensuration & TSD',
            ],
          },
          {
            name: 'General Intelligence & Reasoning (35M)',
            topics: [
              'Analogies, Spatial Visualization, Problem Solving, Visual Memory, Blood Relations, Series, Coding & Syllogism',
            ],
          },
        ],
      },
      {
        id: 'rrb-paramedical',
        name: 'RRB Paramedical Categories',
        conductingBody: 'RRB',
        stages: 'Single CBT → DV & Medical',
        questions: '100 Qs',
        marks: '100 M',
        duration: '90m',
        negativeMarking: '-1/3rd (-0.33)',
        qualifyingCutoff: 'UR/EWS 40% | OBC/SC 30% | ST 25%',
        difficultyLevel: 'Moderate',
        alert: '70% weightage is devoted to post-specific Professional Ability (Nursing, Pharmacy, ECG, Lab, etc.).',
        subjects: [
          {
            name: 'Professional Ability (70M)',
            topics: [
              'Nursing Superintendent: Anatomy, Physiology, Nutrition, Microbiology, Med-Surg, Mental/Community/Pediatric/OBG',
              'ECG Technician: Anatomy, Physiology, Biochemistry, Pharmacology & Cardiovascular Investigations',
              'Pharmacist: Pharmaceutics, Pharm. Chemistry, Pharmacognosy, Pharmacology & Clinical Pharmacy',
            ],
          },
          {
            name: 'Non-Technical Sections (30M)',
            topics: [
              'Arithmetic, GI & Reasoning, General Awareness & 10th-level General Science',
            ],
          },
        ],
      },
      {
        id: 'rrb-mi',
        name: 'RRB Ministerial & Isolated',
        conductingBody: 'RRB',
        stages: 'Single CBT → Skill / Translation → DV',
        questions: '100 Qs',
        marks: '100 M',
        duration: '90m',
        negativeMarking: '-1/3rd (-0.33)',
        qualifyingCutoff: 'Jr. Translator: 60% in Trans. Test',
        difficultyLevel: 'Moderate',
        alert: 'Teaching posts use 85% CBT : 15% Skill Test; Jr. Steno requires 80 WPM dictation.',
        subjects: [
          {
            name: 'Post-Specific Professional Ability & Languages',
            topics: [
              'Teachers / Law / Welfare Inspector / Steno: Core domain syllabus + standard RRB Non-Tech',
              'Jr. Translator (Hindi): Hindi & English Grammar, Comprehension, Translation & Computer Knowledge',
            ],
          },
          {
            name: 'Common RRB Aptitude & Science',
            topics: [
              'Mathematics, GI & Reasoning, General Awareness & 10th-level General Science',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'upsc',
    slug: 'upsc',
    routeHref: '/exams/upsc-state-psc',
    filterGroup: 'govt-jobs',
    shortCode: 'UPSC',
    name: 'UPSC Examinations',
    nameHi: 'संघ लोक सेवा आयोग',
    tagline: 'CSE (IAS/IPS), IFoS, ESE/IES, CMS, IES/ISS & Geo-Scientist',
    logoBg: '#F8FAFC',
    logoColor: '#0E1324',
    iconType: 'shield',
    examCount: 6,
    pdfRef: 'UPSC_All_Exams_Latest_Syllabus.pdf',
    subExams: [
      {
        id: 'upsc-cse',
        name: 'UPSC CSE (IAS / IPS / IFS)',
        conductingBody: 'UPSC',
        stages: 'Prelims → Mains (9 Papers) → Interview (275M)',
        questions: 'Pre: 100 GS + 80 CSAT',
        marks: '2025 M (1750W + 275I)',
        duration: 'Pre: 2h+2h | Mains: 3h/paper',
        negativeMarking: '-1/3rd (GS -0.66, CSAT -0.83)',
        qualifyingCutoff: 'CSAT 33% • Lang A & B 25% qual.',
        difficultyLevel: 'Hard',
        alert: 'Zero normalization (single shift). Descriptive Mains papers have no negative marking.',
        subjects: [
          {
            name: 'Prelims GS Paper I (200M — Merit for Mains)',
            topics: [
              'Current Events, History of India & National Movement, Indian & World Geography',
              'Indian Polity & Governance (Constitution, Panchayati Raj, Public Policy, Rights)',
              'Economic & Social Development, Environment/Ecology/Biodiversity/Climate Change & General Science',
            ],
          },
          {
            name: 'Prelims CSAT Paper II (200M — Qual. 33%)',
            topics: [
              'Comprehension, Interpersonal/Communication Skills, Logical Reasoning & Analytical Ability',
              'Decision Making, General Mental Ability, Class X Basic Numeracy & Data Interpretation',
            ],
          },
          {
            name: 'Mains GS I–IV + Essay (1,250M)',
            topics: [
              'GS I: Heritage, Modern/World History, Indian Society & Physical Geography',
              'GS II: Constitution, Parliament, Judiciary, Governance, Social Justice & International Relations',
              'GS III: Economy, Agriculture, Infrastructure, Sci-Tech, Environment, Disaster Mgmt & Internal Security',
              'GS IV: Ethics, Integrity, Aptitude, Emotional Intelligence, Moral Thinkers & Case Studies',
            ],
          },
          {
            name: 'Optional Subject (500M) & Qualifying Lang (A & B)',
            topics: [
              '1 Optional from 25+ disciplines (2 papers × 250M)',
              'Paper A (Indian Lang.) & Paper B (English) — 300M each, 25% qualifying',
            ],
          },
        ],
      },
      {
        id: 'upsc-ifos',
        name: 'UPSC IFoS (Forest Service)',
        conductingBody: 'UPSC',
        stages: 'Common CSE Prelims → Mains (6 Papers) → Interview (300M)',
        questions: 'Pre: Same as CSE',
        marks: '1700 M (1400W + 300I)',
        duration: 'Mains: 3h each',
        negativeMarking: '-1/3rd (Prelims only)',
        qualifyingCutoff: 'Higher Prelims cutoff than CSE',
        difficultyLevel: 'Hard',
        alert: 'Mains consists of 6 descriptive papers written in English only. Restricted optional subject pairs apply.',
        subjects: [
          {
            name: 'Mains General Papers',
            topics: [
              'Paper I: General English (Essay, Précis, Comprehension, Grammar — 300M)',
              'Paper II: General Knowledge (CA, Polity, History, Geography of Nature — 300M)',
            ],
          },
          {
            name: 'Two Optional Subjects (4 × 200M = 800M)',
            topics: [
              'Agriculture, Ag. Engg., Animal Husbandry & Vet, Botany, Chemistry, Chemical/Civil/Mech Engg.',
              'Forestry, Geology, Mathematics, Physics, Statistics & Zoology (check restricted pairs)',
            ],
          },
        ],
      },
      {
        id: 'upsc-ese',
        name: 'UPSC ESE / IES (Engineering)',
        conductingBody: 'UPSC',
        stages: 'Prelims (500M) → Mains (600M) → Interview (200M)',
        questions: 'P1: 100 | P2: 150',
        marks: '1300 M Total Merit',
        duration: 'P1: 2h | P2: 3h | M: 3h×2',
        negativeMarking: '-1/3rd (Prelims only)',
        qualifyingCutoff: 'All 3 stages count toward merit',
        difficultyLevel: 'Hard',
        alert: 'Unlike CSE, Prelims marks count directly toward the 1,300-mark final merit.',
        subjects: [
          {
            name: 'Prelims Paper I: GS & Engineering Aptitude (200M)',
            topics: [
              'Current Issues, Logical Reasoning, Engineering Maths & Numerical Analysis',
              'Design/Drawing/Safety, Standards & Quality, Energy/Environment, Project Mgmt, Material Science, ICT & Ethics',
            ],
          },
          {
            name: 'Branch Core (Civil / Mech / Elec / E&TC)',
            topics: [
              'Civil: Building Materials, Structural, RCC/Steel, Geotech, Surveying, Hydraulics, Env., Transport, CPM',
              'Mechanical: Thermo, Heat Transfer, IC Engines, Fluid/Turbo, SOM, Machine Design, Mfg & Ind. Engg.',
              'Electrical: Circuits, Fields, Measurements, Power Elec., Control, Machines, Power Systems & Analog/Digital',
              'E&TC: Materials, Analog/Digital Circuits, Signals, Control, Comm., EM Theory & Microprocessors',
            ],
          },
        ],
      },
      {
        id: 'upsc-cms',
        name: 'UPSC CMS (Medical Services)',
        conductingBody: 'UPSC',
        stages: 'Paper I + Paper II (CBT) → Interview (100M)',
        questions: 'P1: 120 | P2: 120',
        marks: '600 M (500W + 100I)',
        duration: '2h + 2h',
        negativeMarking: '-1/3rd per wrong Q',
        qualifyingCutoff: 'Online CBT (English only)',
        difficultyLevel: 'Hard',
        alert: 'Online CBT for MBBS graduates; covers Railways, CGHS, MCD & Ordnance hospitals.',
        subjects: [
          {
            name: 'Paper I: General Medicine & Paediatrics (250M)',
            topics: [
              'Cardiology, Respiratory, GI, Neurology, Hematology, Endocrinology, Infectious Diseases & Critical Care',
              'Newborn Care, Developmental Milestones, Immunization, Birth Defects & Child Health Programs',
            ],
          },
          {
            name: 'Paper II: Surgery, OBG & PSM (250M)',
            topics: [
              'General Surgery, Wound Healing, Trauma, ENT, Ophthalmology, Orthopaedics, Urology & Neurosurgery',
              'Antenatal/Intranatal/Postnatal Care, Labour, Neoplasms, Contraception & MTP',
              'Epidemiology, Biostatistics, Demography, Communicable/Non-Comm. Diseases & National Health Programmes',
            ],
          },
        ],
      },
      {
        id: 'upsc-ies-iss',
        name: 'UPSC IES / ISS (Econ. & Stat.)',
        conductingBody: 'UPSC',
        stages: '6 Written Papers (1000M) → Viva Voce (200M)',
        questions: 'Obj + Descriptive',
        marks: '1200 M (1000W + 200V)',
        duration: '3h per paper',
        negativeMarking: '-1/3rd (Obj. only)',
        qualifyingCutoff: 'No neg. on descriptive papers',
        difficultyLevel: 'Hard',
        alert: 'ISS Statistics I & II are Objective (-1/3rd); III & IV plus all IES papers are Descriptive.',
        subjects: [
          {
            name: 'IES — Indian Economic Service',
            topics: [
              'Paper I: General English (Desc.) & Paper II: General Studies (Desc.)',
              'Papers III–V: General Economics I, II & III & Paper VI: Indian Economics (Desc.)',
            ],
          },
          {
            name: 'ISS — Indian Statistical Service',
            topics: [
              'Paper I: General English (Desc.) & Paper II: General Studies (Desc.)',
              'Papers III–IV: Statistics I & II (Objective) & Papers V–VI: Statistics III & IV (Desc.)',
            ],
          },
        ],
      },
      {
        id: 'upsc-cgse',
        name: 'UPSC Geo-Scientist (CGSE)',
        conductingBody: 'UPSC',
        stages: 'Prelims (400M) → Mains (600M) → Interview (200M)',
        questions: 'OMR + 3 Desc.',
        marks: '1200 M Total Merit',
        duration: 'Pre: 2h+2h',
        negativeMarking: '-1/3rd (Prelims only)',
        qualifyingCutoff: 'All 3 stages count toward merit',
        difficultyLevel: 'Hard',
        alert: 'English only across all stages. Mains has 3 descriptive papers in Geology, Geophysics, or Chemistry.',
        subjects: [
          {
            name: 'Stage I Prelims (400M OMR)',
            topics: [
              'Paper I: General Studies (100M, 2h)',
              'Paper II: Stream-Specific Paper (300M, 2h)',
            ],
          },
          {
            name: 'Stage II Mains (600M Conv.)',
            topics: [
              '3 Descriptive Papers (200M each) in Geology / Geophysics / Chemistry',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'police',
    slug: 'police',
    routeHref: '/exams/police',
    filterGroup: 'defence-police',
    shortCode: 'POL',
    name: 'Police Examinations',
    nameHi: 'राज्य एवं दिल्ली पुलिस भर्ती',
    tagline: 'UP Police Constable/SI, Delhi Police Constable/HCM/AWO-TPO & Bihar SI',
    logoBg: '#FEF2F2',
    logoColor: '#B91C1C',
    iconType: 'badge',
    examCount: 6,
    pdfRef: 'Police_All_Exams_Latest_Syllabus.pdf',
    subExams: [
      {
        id: 'up-police-constable',
        name: 'UP Police Constable',
        conductingBody: 'UPPRPB',
        stages: 'Written → DV / PST → PET',
        questions: '150 Qs',
        marks: '300 M',
        duration: '120m',
        negativeMarking: '-0.5* (verify CEN)',
        qualifyingCutoff: 'PET: 4.8 km/25m (M), 2.4 km/14m (F)',
        difficultyLevel: 'Easy',
        alert: 'Verify negative marking in the exact notification (-0.5 on +2Q reported on most cycles).',
        subjects: [
          {
            name: 'General Hindi (सामान्य हिंदी)',
            topics: [
              'वर्णमाला, तत्सम-तद्भव, पर्यायवाची, विलोम, अनेकार्थक, वाक्यांश के लिए एक शब्द, वाक्य शुद्धि',
              'लिंग, वचन, कारक, सर्वनाम, विशेषण, क्रिया, काल, वाच्य, उपसर्ग, प्रत्यय, संधि, समास, मुहावरे',
              'रस, छंद, अलंकार, अपठित बोध, प्रसिद्ध कवि एवं रचनाएँ, हिंदी में पुरस्कार',
            ],
          },
          {
            name: 'General Knowledge & UP Special',
            topics: [
              'Indian History & National Movement, Geography (India & UP Special), Economy, Science & CA',
              'Indian Constitution (FR, DPSP, Parliament, Judiciary, Panchayati Raj)',
            ],
          },
          {
            name: 'Numerical Ability & Mental Aptitude / Reasoning',
            topics: [
              'Number System, Simplification, HCF/LCM, Ratio, %, Profit/Loss, SI/CI, Partnership, TSD, DI & Mensuration',
              'Series, Coding-Decoding, Blood Relations, Direction, Venn, Syllogism, Clocks/Calendars & Police Ethics',
            ],
          },
        ],
      },
      {
        id: 'up-police-si',
        name: 'UP Police SI (Daroga)',
        conductingBody: 'UPPRPB',
        stages: 'Written → DV / PST → PET',
        questions: '160 Qs',
        marks: '400 M',
        duration: '120m',
        negativeMarking: '0 (No Neg. Marking)',
        qualifyingCutoff: '35% EACH section & 50% overall',
        difficultyLevel: 'Hard',
        alert: 'Strict sectional gate: must score ≥35% in EACH of the 4 sections AND ≥50% overall. Includes updated BNS/BNSS/BSA.',
        subjects: [
          {
            name: 'Mool Vidhi, Constitution & GK',
            topics: [
              'Criminal Law basics (BNS/BNSS/BSA), Crime against Women/Children, SC/ST Act, Motor Vehicles Act',
              'Cyber Crime, Environment Protection, RTI, Income Tax basics & Indian Constitution',
              'History, Geography (India & UP), Economy, Science & Current Affairs',
            ],
          },
          {
            name: 'General Hindi (सामान्य हिंदी)',
            topics: [
              'Complete UP Police Hindi Grammar + रस, छंद, अलंकार, साहित्य अकादमी पुरस्कार एवं प्रमुख रचनाएँ',
            ],
          },
          {
            name: 'Numerical Ability & Mental Aptitude / Reasoning',
            topics: [
              'Arithmetic + 3D Mensuration, Installment CI, Probability/P&C & tough DI',
              'Police System, Law & Order, Rule of Law, Gender Sensitivity, Ethics & complex Puzzles',
            ],
          },
        ],
      },
      {
        id: 'delhi-police-constable',
        name: 'Delhi Police Constable (Exe.)',
        conductingBody: 'SSC',
        stages: 'CBT → PE&MT',
        questions: '100 Qs',
        marks: '100 M',
        duration: '90m',
        negativeMarking: '-0.25',
        qualifyingCutoff: 'UR 35% | Res 30% | ESM 25%',
        difficultyLevel: 'Moderate',
        alert: 'Valid LMV Driving Licence is MANDATORY for male candidates on PE&MT date (learner licence NOT accepted).',
        subjects: [
          {
            name: 'General Knowledge / Current Affairs (50M)',
            topics: [
              'Static GK, Art & Culture, Amendments, 6-month CA, History, Geography, Polity & Science',
            ],
          },
          {
            name: 'Reasoning (25M) & Maths (15M)',
            topics: [
              'Verbal & Non-Verbal Reasoning (Paper Folding, Embedded Figures, Coding, Date/Address Matching)',
              'Arithmetic: Number System, HCF/LCM, %, Profit/Loss, SI/CI, Ratio, Time & Work/Distance, Average',
            ],
          },
          {
            name: 'Computer Fundamentals (10M)',
            topics: [
              'MS Word (formatting), MS Excel (elements, formulas, editing), Email, Internet, WWW & Browsers',
            ],
          },
        ],
      },
      {
        id: 'delhi-police-hcm',
        name: 'Delhi Police HCM',
        conductingBody: 'SSC',
        stages: 'CBT → PE&MT → Typing Test (25M)',
        questions: '100 Qs',
        marks: '100 M',
        duration: '90m',
        negativeMarking: '-0.25 / -0.50* (verify notice)',
        qualifyingCutoff: 'Typing Test (25M) + PE&MT',
        difficultyLevel: 'Moderate',
        alert: 'Sources report both -0.25 and -0.50 across cycles — verify the active SSC HCM notice.',
        subjects: [
          {
            name: 'GA (20), Reasoning (25) & Quant (20)',
            topics: [
              'GA & CA, Verbal/Non-Verbal Reasoning',
              'Arithmetic + Algebra, Geometry, Trigonometry, Mensuration (2D/3D) & DI',
            ],
          },
          {
            name: 'English Language (25M) & Computer (10M)',
            topics: [
              'Spotting Errors, Fillers, Synonyms/Antonyms, Spelling, Idioms, Voice, Narration, Cloze & RC',
              'MS Word, MS Excel formulas, Email, Internet & Browsers',
            ],
          },
        ],
      },
      {
        id: 'delhi-police-awo-tpo',
        name: 'Delhi Police AWO / TPO',
        conductingBody: 'SSC',
        stages: 'CBT → PE&MT → Trade Test',
        questions: '100 Qs',
        marks: '100 M',
        duration: '90m',
        negativeMarking: 'As per notice',
        qualifyingCutoff: 'PE&MT + Trade Test',
        difficultyLevel: 'Hard',
        alert: 'Replaces English with General Science (25M) — Physics & Chemistry heavy.',
        subjects: [
          {
            name: 'General Science (25M)',
            topics: [
              'Physics & Chemistry fundamentals (Class 10–12 applied concepts)',
            ],
          },
          {
            name: 'Maths (25), Reasoning (20), GA (20) & Computer (10)',
            topics: [
              'Arithmetic + Algebra, Geometry, Trigonometry, Mensuration & DI',
              'Standard SSC Reasoning, GA/CA & MS Word/Excel/Internet',
            ],
          },
        ],
      },
      {
        id: 'bihar-police-si',
        name: 'Bihar Police SI (BPSSC)',
        conductingBody: 'BPSSC',
        stages: 'Prelims → Mains (P1 Hindi + P2 GS) → PET / PST',
        questions: 'Pre: 100 | Mains: 100+100',
        marks: 'Pre: 200 | Mains: 400',
        duration: '120m each',
        negativeMarking: '-0.2 (1/10th on +2Q)',
        qualifyingCutoff: '30% min. (Hindi P1 Qual.)',
        difficultyLevel: 'Hard',
        alert: 'Unique 1/10th penalty (-0.2 on +2M Qs). PET includes Shot Put (Gola Fek: 16 lb to 16 ft M).',
        subjects: [
          {
            name: 'Prelims: GK & Current Affairs (200M)',
            topics: [
              'National/International Current Affairs, Static GK, History, Geography, Polity, Economy & Science',
            ],
          },
          {
            name: 'Mains Paper 1: General Hindi (200M Qual. 30%)',
            topics: [
              'Hindi Grammar, Vocabulary, Comprehension, Sentence Correction & Usage',
            ],
          },
          {
            name: 'Mains Paper 2: GS, Science, Polity, Maths & Reas. (200M)',
            topics: [
              'General Studies, General Science, Civics, Indian History/Geography, Maths & Mental Ability',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'teaching',
    slug: 'teaching',
    routeHref: '/exams/teaching',
    filterGroup: 'teaching',
    shortCode: 'TET',
    name: 'Teaching Examinations',
    nameHi: 'शिक्षक पात्रता एवं भर्ती परीक्षाएँ',
    tagline: 'CTET, UPTET, UP Super TET (2026), KVS (2-Tier) & BPSC TRE 4.0',
    logoBg: '#FAF5FF',
    logoColor: '#7E22CE',
    iconType: 'graduation',
    examCount: 5,
    pdfRef: 'Teaching_All_Exams_Latest_Syllabus.pdf',
    subExams: [
      {
        id: 'ctet',
        name: 'CTET (Paper I & II)',
        conductingBody: 'CBSE',
        stages: 'Single OMR Eligibility Exam (Lifetime)',
        questions: '150 Qs',
        marks: '150 M',
        duration: '150m',
        negativeMarking: '0 (None)',
        qualifyingCutoff: '60% UR (90/150) | 55% Res (82/150)',
        difficultyLevel: 'Easy',
        alert: 'Roughly 90 of 150 marks in Paper I (and 80 in Paper II) test Pedagogy & classroom reasoning.',
        subjects: [
          {
            name: 'Child Development & Pedagogy (CDP — 30M)',
            topics: [
              'Growth & Development, Piaget/Kohlberg/Vygotsky, Gardner Intelligence, Gender Bias',
              'CCE, Inclusive Education & CWSN (Dyslexia, ADHD, Autism), NEP-2020, NCF-2023 & RTE 2009',
            ],
          },
          {
            name: 'Language I & II (30M each)',
            topics: [
              'Unseen Prose & Poetry Comprehension, Grammar, Language Acquisition vs Learning, LSRW & Remedial Teaching',
            ],
          },
          {
            name: 'Mathematics / Science / EVS / SST',
            topics: [
              'Paper I: Maths (15C+15P) & 6 EVS Themes (Family, Food, Shelter, Water, Travel, Things We Make)',
              'Paper II: Maths & Science (40C+20P) OR Social Studies (40C+20P) — NCERT Classes 6–8',
            ],
          },
        ],
      },
      {
        id: 'uptet',
        name: 'UPTET (Paper I & II)',
        conductingBody: 'UPESSC',
        stages: 'Single OMR Eligibility Exam (Lifetime)',
        questions: '150 Qs',
        marks: '150 M',
        duration: '150m',
        negativeMarking: '0 (None)',
        qualifyingCutoff: '60% UR | 55% UP-domiciled Res.',
        difficultyLevel: 'Easy',
        alert: 'Language I is fixed Hindi (grammar-heavy); reserved concession (82/150) applies only to UP-domiciled candidates.',
        subjects: [
          {
            name: 'CDP & Child Psychology (30M)',
            topics: [
              'Learning Theories (Pavlov, Thorndike, Skinner, Gestalt), Motivation, Individual Differences & Inclusive Ed.',
            ],
          },
          {
            name: 'Hindi + Language II (English / Urdu / Sanskrit)',
            topics: [
              'तत्सम-तद्भव, संधि, समास, अलंकार, रस, छंद, कारक, विलोम, पर्यायवाची & Language II grammar/comprehension',
            ],
          },
          {
            name: 'Maths, EVS (UP Special) / Science / SST',
            topics: [
              'UP-specific geography/polity in EVS; Paper II SST adds Home Science, PE, Music & Horticulture',
            ],
          },
        ],
      },
      {
        id: 'up-super-tet',
        name: 'UP Super TET (2026 Rev.)',
        conductingBody: 'UPESSC',
        stages: 'Written Exam (100% Merit*, No Interview)',
        questions: '120 Qs*',
        marks: '360 M*',
        duration: '120m*',
        negativeMarking: '-1 on +3M*',
        qualifyingCutoff: 'Academic index dropped (Advt 05/2026)',
        difficultyLevel: 'Hard',
        alert: 'Revised Advt. 05/2026 reports 120Q / 360M / -1 neg. & 100% written merit — verify final notice on upessc.up.gov.in.',
        subjects: [
          {
            name: 'Languages, GK/CA, Maths, Science & EVS/SST',
            topics: [
              'Hindi, English & Sanskrit grammar + comprehension',
              'GK/Current Affairs, Class 10 Maths/Science, UP GK, Environment & Social Studies',
            ],
          },
          {
            name: 'Pedagogy, Reasoning & IT',
            topics: [
              'Teaching Methodology, Child Psychology, Life Skills/Management/Aptitude',
              'Logical Reasoning & Information Technology (IT)',
            ],
          },
        ],
      },
      {
        id: 'kvs-prt-tgt-pgt',
        name: 'KVS (PRT / TGT / PGT)',
        conductingBody: 'KVS',
        stages: 'Tier 1 (OMR) → Tier 2 (85%) → Interview (15%)',
        questions: 'T1: 100 | T2: Obj+Desc',
        marks: 'T1: 300 | T2: 100',
        duration: 'T1: 120m | T2: 2.5h',
        negativeMarking: 'T1: -1 (+3M) | T2 Obj: -0.25',
        qualifyingCutoff: 'Final Merit = T2 (85%) + Int. (15%)',
        difficultyLevel: 'Hard',
        alert: 'NEW 2026 2-Tier Pattern: Tier 1 screening (300M) + Tier 2 Subject Objective (60M, -0.25) & Descriptive (40M).',
        subjects: [
          {
            name: 'Tier 1 OMR Screening (100Q / 300M)',
            topics: [
              'General Reasoning, Numeric Ability, Basic Computer Literacy',
              'General Knowledge, English (10) + MIL (10)',
            ],
          },
          {
            name: 'Tier 2 Subject Knowledge (Obj 60M + Desc 40M)',
            topics: [
              'Deep curriculum design, reflective teaching & descriptive pedagogy case answers',
              'Post-specific subject mastery up to Class 11–12 / Graduation NCERT + Exemplar depth',
            ],
          },
        ],
      },
      {
        id: 'bpsc-tre-4',
        name: 'BPSC TRE 4.0 (Classes 1–12)',
        conductingBody: 'BPSC',
        stages: 'Single OMR Exam (No Interview)',
        questions: '150 Qs (5 Options A–E)',
        marks: '150 M',
        duration: '150m',
        negativeMarking: '-1/3rd (blank also -1/3!)',
        qualifyingCutoff: 'Part I Lang (30Q) 30% qual.',
        difficultyLevel: 'Hard',
        alert: 'CRITICAL: 5 options (A–E) with -1/3rd negative marking. Leaving a question blank ALSO deducts -1/3rd — mark Option E to skip safely!',
        subjects: [
          {
            name: 'Part I: Language (30Q — Qualifying 30%)',
            topics: [
              'English + Hindi / Urdu / Bangla comprehension & grammar',
            ],
          },
          {
            name: 'Part II: General Studies (40Q; 120Q Primary)',
            topics: [
              'Elementary Maths, Mental Ability, General Awareness, General Science, Social Science',
              'Indian National Movement, Geography & Environment (including Bihar context)',
            ],
          },
          {
            name: 'Part III: Concerned Subject (80Q for 6–12)',
            topics: [
              'NCERT + Exemplar multi-statement 5-option MCQs for Classes 6–8, 9–10 & 11–12',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'defence',
    slug: 'defence',
    routeHref: '/exams/defence',
    filterGroup: 'defence-police',
    shortCode: 'DEF',
    name: 'Defence Examinations',
    nameHi: 'रक्षा एवं अर्धसैनिक बल परीक्षाएँ',
    tagline: 'NDA, CDS, AFCAT, CAPF AC, Agniveer (Army/Navy/Vayu) & Coast Guard',
    logoBg: '#ECFEFF',
    logoColor: '#0E7490',
    iconType: 'award',
    examCount: 6,
    pdfRef: 'Defence_All_Exams_Latest_Syllabus.pdf',
    subExams: [
      {
        id: 'nda-na',
        name: 'NDA & NA (I & II)',
        conductingBody: 'UPSC',
        stages: 'Written (900M) → 5-day SSB (900M) → Medical',
        questions: 'Maths: 120 | GAT: 150',
        marks: '900 W + 900 SSB = 1800',
        duration: '150m + 150m',
        negativeMarking: '-0.83 (Maths) / -1.33 (GAT)',
        qualifyingCutoff: '~25% each paper | ~33% agg.',
        difficultyLevel: 'Hard',
        alert: 'Maths Gate: Paper II (GAT, 600M) is NOT evaluated if you fail the minimum qualifying score in Paper I (Maths).',
        subjects: [
          {
            name: 'Paper I: Mathematics (120Q / 300M)',
            topics: [
              'Algebra (Sets, Complex, Quadratic, AP/GP/HP, P&C, Binomial, Log), Matrices & Determinants',
              'Trigonometry, Analytical Geometry (2D/3D), Calculus, Differential Eqs, Vector Algebra, Stats & Prob.',
            ],
          },
          {
            name: 'Paper II Part A: English (200M)',
            topics: [
              'Grammar & Usage, Vocabulary, Comprehension, Cohesion, Spotting Errors, Idioms & Ordering',
            ],
          },
          {
            name: 'Paper II Part B: GK (400M)',
            topics: [
              'Physics (100M), Chemistry (60M), General Science/Bio (40M)',
              'History & Freedom Movement (80M), Geography (80M) & Current Events (40M)',
            ],
          },
        ],
      },
      {
        id: 'cds',
        name: 'CDS (IMA / INA / AFA / OTA)',
        conductingBody: 'UPSC',
        stages: 'Written → 5-day SSB → Medical',
        questions: '3 Papers (OTA: 2)',
        marks: '300 W (OTA: 200 W)',
        duration: '2h each paper',
        negativeMarking: '-1/3rd (-0.33/Q)',
        qualifyingCutoff: '20% MIN. in EACH subject mandatory!',
        difficultyLevel: 'Hard',
        alert: 'CDS 20% Rule: Scoring below 20% in ANY single subject (English, GK, or Maths) disqualifies you before ranking.',
        subjects: [
          {
            name: 'English (100M — All Academies)',
            topics: [
              'RC, Spotting Errors, Sentence Improvement, Cloze, PQRS Ordering, Synonyms/Antonyms, Parts of Speech',
            ],
          },
          {
            name: 'General Knowledge (100M — All Academies)',
            topics: [
              'Current Affairs & Defence News, History, Geography, Polity, Economy, Science, Ecology & Exercises',
            ],
          },
          {
            name: 'Elementary Mathematics (100M — IMA/INA/AFA)',
            topics: [
              'Number System, Arithmetic, Algebra, Trig, Heights/Distances, Geometry, Mensuration 2D/3D & Statistics',
            ],
          },
        ],
      },
      {
        id: 'afcat',
        name: 'AFCAT (IAF)',
        conductingBody: 'C-DAC / IAF',
        stages: 'Online CBT → 5-day AFSB → Medical',
        questions: '100 Qs (+EKT* 50Q)',
        marks: '300 M (+EKT* 150M)',
        duration: '120m (no sec. timer)',
        negativeMarking: '-1 on +3M (EKT*: 0)',
        qualifyingCutoff: '~140–160 (Flying safe: 165+)',
        difficultyLevel: 'Moderate',
        alert: 'Verify EKT status for Technical Branch on afcat.cdac.in before applying (some 2025–26 sources note discontinuation).',
        subjects: [
          {
            name: 'Verbal Ability in English & GA',
            topics: [
              'RC (2 passages), Error Spotting, Synonyms/Antonyms, Cloze Test & Idioms',
              'Defence Ranks/Missiles/Exercises, Sports, History, Geo, Polity & 12-month CA',
            ],
          },
          {
            name: 'Numerical Ability & Military Aptitude',
            topics: [
              'Class 10 Arithmetic: TSD, Time & Work, SI/CI, Profit/Loss, Ratio, %',
              'Spatial Ability (highest differentiator): Dot Situation, 3D Folding, Mirror/Rotation & Venn',
            ],
          },
        ],
      },
      {
        id: 'capf-ac',
        name: 'CAPF (Assistant Commandant)',
        conductingBody: 'UPSC',
        stages: 'P1 + P2 → PET/PST → Interview (150M)',
        questions: 'P1: 125 Obj | P2: 6 Desc',
        marks: '600 M (450W + 150I)',
        duration: 'P1: 2h | P2: 3h',
        negativeMarking: '-1/3rd (-0.66) P1 | 0 P2',
        qualifyingCutoff: 'P1 gate mandatory for P2 evaluation',
        difficultyLevel: 'Hard',
        alert: 'Paper II (Descriptive) is evaluated ONLY if you clear the Paper I cutoff. Essays allowed in EN or HI; rest in EN only.',
        subjects: [
          {
            name: 'Paper I: General Ability & Intelligence (250M)',
            topics: [
              'Logical Reasoning, Quant, DI, General Science (IT, Biotech, Environment)',
              'Current Events, Indian Polity/Economy, Human Rights, Security Issues, History & Geography',
            ],
          },
          {
            name: 'Paper II: GS, Essay & Comprehension (200M)',
            topics: [
              'Part A (80M, EN/HI): 4 Essays on History, Polity, Economy, Security, Human Rights',
              'Part B (120M, EN only): Précis, Counter-Arguments, Report Writing, RC & Grammar',
            ],
          },
        ],
      },
      {
        id: 'agniveer',
        name: 'Agniveer (Army / Navy / Vayu)',
        conductingBody: 'Armed Forces',
        stages: 'Online CEE / CBT → PFT → Adapt. → Medical',
        questions: '50 to 100 Qs (by trade)',
        marks: '50 to 200 M',
        duration: '45m to 60m',
        negativeMarking: '-0.25 to -1 (by trade)*',
        qualifyingCutoff: 'Army GD: 35/100 | Tech/Clerk: 80/200',
        difficultyLevel: 'Moderate',
        alert: 'Army GD negative marking varies by notice (-0.5 vs 0) — confirm on your active rally CEE notification.',
        subjects: [
          {
            name: 'Army GD / Tech / Clerk',
            topics: [
              'GD (50Q/100M/60m): GK, Gen. Science, Maths & Reasoning',
              'Tech (50Q/200M/60m): GK, Maths, Physics & Chemistry',
              'Clerk/SKT (50Q/200M/60m): GK, Sci, Maths, Computer & English (32/part min)',
            ],
          },
          {
            name: 'Navy SSR / MR (100Q / 100M / 60m)',
            topics: [
              'SSR (12th PCM): English, Science, Maths & GA (-0.25 neg.)',
              'MR (10th): Science & Maths + GA (-0.25 neg., state-wise cutoff)',
            ],
          },
          {
            name: 'Air Force Vayu (X / Y Group)',
            topics: [
              'X Group (70Q/60m): English (20), Physics (25) & Maths (25) — Class 11–12',
              'Y Group (50Q/45m): English (20) & RAGA (30) (-0.25 neg., sectional cutoff)',
            ],
          },
        ],
      },
      {
        id: 'coast-guard-cgept',
        name: 'Coast Guard (CGEPT Navik)',
        conductingBody: 'ICG',
        stages: 'Stage I CBT → Stage II PFT / Adapt. / DV / Med.',
        questions: '100 Qs',
        marks: '100 M',
        duration: '60m (~36s/Q)',
        negativeMarking: '0 (None)',
        qualifyingCutoff: '40 UR/EWS/OBC | 35 SC/ST',
        difficultyLevel: 'Easy',
        alert: 'Zero negative marking — attempt all 100 questions! Continuous PFT (1.6 km run, squats, push-ups, sit-ups).',
        subjects: [
          {
            name: 'Core Aptitude & Science',
            topics: [
              'Mathematics, Physics/General Science, English, Reasoning & General Knowledge',
              'Post-specific technical depth for Navik GD / DB / Yantrik',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'engineering-medical',
    slug: 'engineering-medical',
    routeHref: '/exams/engineering-medical',
    filterGroup: 'engineering-medical',
    shortCode: 'JEE+',
    name: 'Engineering, Medical & CUET',
    nameHi: 'इंजीनियरिंग, मेडिकल एवं CUET प्रवेश',
    tagline: 'JEE Main, JEE Advanced, NEET UG, GATE, CUET UG, BITSAT & VITEEE',
    logoBg: '#FFF1F2',
    logoColor: '#BE123C',
    iconType: 'cpu',
    examCount: 7,
    pdfRef: 'Engg_Medical_CUET_All_Exams_Latest_Syllabus.pdf',
    subExams: [
      {
        id: 'jee-main',
        name: 'JEE Main (P1 B.Tech)',
        conductingBody: 'NTA',
        stages: '2 CBT Sessions (Jan & Apr; best counts)',
        questions: '75 Qs',
        marks: '300 M',
        duration: '180m (3h)',
        negativeMarking: 'MCQ +4/-1 • NVT +4/-1*',
        qualifyingCutoff: '99+ %ile ≈ 200+/300 (JEE Adv. qual.)',
        difficultyLevel: 'Hard',
        alert: 'Verify active NTA bulletin whether all 5 NVT questions are compulsory with -1 negative marking.',
        subjects: [
          {
            name: 'Physics (Mechanics + ED + Modern = 70–75%)',
            topics: [
              'Units/Errors, Kinematics, Laws of Motion, WEP, COM, Rotation, Gravitation, Fluids, Thermo, SHM & Waves',
              'Electrostatics, Current, Magnetism, EMI/AC, EM Waves, Ray & Wave Optics, Dual Nature, Atoms/Nuclei, Semiconductors',
            ],
          },
          {
            name: 'Chemistry (Org / Phys / Inorg)',
            topics: [
              'Physical: Mole Concept, Atomic Structure, Thermo, Equilibrium, Redox, Solutions, Electrochemistry, Kinetics',
              'Inorganic: Periodicity, Bonding/VSEPR/MOT, s/p/d/f-Block, Coordination Compounds & Salt Analysis',
              'Organic: GOC, Isomerism, Hydrocarbons, Haloalkanes, Alcohols/Phenols, Carbonyls, Amines & Biomolecules',
            ],
          },
          {
            name: 'Mathematics (Calculus + Alg + Coord = 65–75%)',
            topics: [
              'Sets/Functions, Complex Numbers, Quadratic, Sequences, P&C, Binomial, Matrices/Determinants, Prob & Stats',
              'Trig, Limits/Continuity/Differentiability, AOD, Integration, Area, Diff. Eqs, Straight Lines, Conics, Vectors & 3D',
            ],
          },
        ],
      },
      {
        id: 'jee-advanced',
        name: 'JEE Advanced',
        conductingBody: 'IITs',
        stages: 'Paper 1 + Paper 2 (same day compulsory)',
        questions: 'Variable (P1 + P2)',
        marks: '360 M (180+180)',
        duration: '360m (6h total)',
        negativeMarking: 'Single -1 | Multi -1/-2 | NAT 0',
        qualifyingCutoff: 'Subject + aggregate IIT cutoffs',
        difficultyLevel: 'Hard',
        alert: 'Exact marking rules display on screen at exam start. Multi-correct gives partial credit (+3/+2/+1) but ANY wrong option triggers -1 or -2.',
        subjects: [
          {
            name: 'Physics, Chemistry & Mathematics (Multi-concept)',
            topics: [
              'Calculus-based rotational + EM + Thermo derivations',
              'Stereochemistry, multi-step organic synthesis, Thermodynamics & Quantum depth',
              'Olympiad-style blended Algebra, Calculus, Coordinate Geometry & Probability',
            ],
          },
        ],
      },
      {
        id: 'neet-ug',
        name: 'NEET UG 2026',
        conductingBody: 'NTA',
        stages: 'Single Offline Pen-and-Paper OMR (13 Langs)',
        questions: '180 Qs (Compulsory)',
        marks: '720 M',
        duration: '180m (3h)',
        negativeMarking: '+4 / -1',
        qualifyingCutoff: '50th %ile UR/EWS | 40th OBC/SC/ST',
        difficultyLevel: 'Hard',
        alert: 'Legacy 200Q optional Section B / 3h20m pattern is superseded — NEET UG 2026 is 180 compulsory Qs / 3 hrs.',
        subjects: [
          {
            name: 'Biology — Botany & Zoology (90Q / 50%)',
            topics: [
              'Class 11: Diversity, Classification, Kingdoms, Morphology/Anatomy, Cell, Biomolecules, Plant & Human Physiology',
              'Class 12: Reproduction, Genetics & Molecular Basis, Evolution, Human Health, Microbes, Biotech & Ecology',
            ],
          },
          {
            name: 'Physics (45Q / 25%)',
            topics: [
              'Complete Class 11 & 12 NCERT Physics, Optics, Modern Physics, Semiconductors & Experimental Skills',
            ],
          },
          {
            name: 'Chemistry (45Q / 25%)',
            topics: [
              'Line-by-line NCERT Inorganic, Named Organic Reactions & Physical Chemistry numericals',
            ],
          },
        ],
      },
      {
        id: 'gate-2026',
        name: 'GATE 2026 (30 Papers)',
        conductingBody: 'IIT Guwahati',
        stages: 'Single CBT (EN only, Virtual Calc.)',
        questions: '65 Qs',
        marks: '100 M (GA 15 + Core 85)',
        duration: '180m (3h)',
        negativeMarking: 'MCQ -1/3 (1M), -2/3 (2M) | MSQ/NAT 0',
        qualifyingCutoff: '~25–38/100 (paper-wise)',
        difficultyLevel: 'Hard',
        alert: 'MSQ has NO negative marking and NO partial credit (all-or-nothing). NAT has NO negative marking — attempt ALL NATs!',
        subjects: [
          {
            name: 'General Aptitude (15M) & Engg. Maths (~13M)',
            topics: [
              'Verbal & Quantitative Aptitude, Analytical & Spatial Aptitude',
              'Linear Algebra (Eigenvalues, LU), Calculus, Vector Calculus, Complex Analysis, Transforms & Numerical Methods',
            ],
          },
          {
            name: 'Core Disciplines (CS / DA / EE / EC / ME / CE)',
            topics: [
              'CS: Discrete Maths, Digital Logic, COA, Prog/DSA, Algorithms, TOC, Compiler, OS, DBMS, Networks',
              'DA: Prob/Stat, Linear Algebra, Python/DSA, DBMS, Machine Learning & AI',
              'EE/EC/ME/CE: Circuits, Signals, Control, EMFT, Thermo, SOM, Fluid, Structural/Geotech & Transport',
            ],
          },
        ],
      },
      {
        id: 'cuet-ug',
        name: 'CUET UG 2026',
        conductingBody: 'NTA',
        stages: 'CBT (37 Subjects, max 5 chosen)',
        questions: '50 Qs / subject',
        marks: '250 M / subject (up to 1250)',
        duration: '60m / subject',
        negativeMarking: '+5 / -1',
        qualifyingCutoff: '700–800+/1000 good (DU/BHU higher)',
        difficultyLevel: 'Easy',
        alert: '2026 Shift: 6 domain subjects discontinued (Entrepreneurship, Teaching Apt., Fashion, Tourism, Legal Studies, Engg. Graphics) — shifted to GAT.',
        subjects: [
          {
            name: 'Section I: Languages (13 Langs, max 2)',
            topics: [
              'Reading Comprehension, Vocabulary & Grammar',
            ],
          },
          {
            name: 'Section II: Domain Subjects (23 Subjects)',
            topics: [
              'Strictly NCERT Class 12 syllabus across chosen domains (Physics, Chem, Bio, Maths, Commerce, Humanities)',
            ],
          },
          {
            name: 'Section III: General Aptitude Test (GAT)',
            topics: [
              'GK, Current Affairs, Class 8 Arithmetic & Verbal/Non-Verbal Reasoning',
            ],
          },
        ],
      },
      {
        id: 'bitsat',
        name: 'BITSAT 2026',
        conductingBody: 'BITS Pilani',
        stages: 'CBT (EN only, +12 Bonus Qs)',
        questions: '150 std (+12 bonus)',
        marks: '450 M (486 max)',
        duration: '180m (3h)',
        negativeMarking: '+3 / -1 (incl. bonus)',
        qualifyingCutoff: 'Raw score rank only (no percentile)',
        difficultyLevel: 'Moderate',
        alert: '12 bonus questions unlock ONLY after answering all 150 standard questions (no going back).',
        subjects: [
          {
            name: 'Physics (40) & Chemistry (40)',
            topics: [
              'NCERT Class 11–12 Physics & Physical/Inorganic/Organic Chemistry',
            ],
          },
          {
            name: 'Mathematics / Biology',
            topics: [
              'Class 11–12 Calculus, Coordinate Geometry, Algebra, Probability (or Biology for B.Pharm)',
            ],
          },
          {
            name: 'English (15) & Logical Reasoning (10)',
            topics: [
              'RC, Vocabulary, Grammar, Analogies, Coding, Number Series & Non-Verbal Reasoning',
            ],
          },
        ],
      },
      {
        id: 'viteee',
        name: 'VITEEE 2026',
        conductingBody: 'VIT Vellore',
        stages: 'CBT (EN only, Cat 1–5 counselling)',
        questions: '125 Qs',
        marks: '500 M',
        duration: '150m (2.5h)',
        negativeMarking: '+4 / -1 (NEW in 2026!)',
        qualifyingCutoff: '400+ target for Category 1 CSE',
        difficultyLevel: 'Moderate',
        alert: 'BIGGEST 2026 SHIFT: Negative marking (+4 / -1) introduced for the FIRST TIME ever — stop blind guessing!',
        subjects: [
          {
            name: 'PCM / PCB + English & Aptitude',
            topics: [
              'NCERT Class 12-aligned Physics, Chemistry & Mathematics / Biology',
              'English comprehension/grammar & quantitative/logical Aptitude',
            ],
          },
        ],
      },
    ],
  },
];
