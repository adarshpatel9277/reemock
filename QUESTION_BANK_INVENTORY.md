# ReeMock Question Bank Inventory

Generated: `2026-12-18T17:00:55.681Z` (18 Dec 2026, 10:30:55 pm IST)

> Read-only paginated audit of live Supabase tables (`range(from, to)` in batches of 1,000 rows). No database rows were modified.

## Executive Summary

| Metric | Count |
| :--- | ---: |
| Total Unique Questions (`questions`) | 10,042 |
| Published Questions (`status = 'published'`) | 10,042 |
| Total Cross-Exam Mappings (`question_exam_map`) | 40,193 |
| Total Live Mock Tests (`is_published = true`) | 1,090 |
| — Competitive Full-Length Mocks | 32 |
| — Competitive Sectional Mocks | 355 |
| — Competitive Topic Mocks | 525 |
| — Competitive PYQ Mocks | 17 |
| — University Live Mocks | 161 |
| Total Question-to-Mock Links (`mock_test_questions`) | 23,512 |
| Total Bilingual Questions (EN + HI non-empty) | 10,042 (100.0%) |
| PYQ-Flagged Questions (`is_pyq = true`) | 0 |
| Shared `University NEP-2020 Core` Pool Questions | 650 |
| Unmapped Questions (no `question_exam_map` or competitive mock) | 0 |
| Duplicate Normalized `question_en` Texts | 0 extra rows (0 groups) |
| University Theory Q&A (`university_theory_questions`) | 0 |

## Breakdown by Competitive Exam Category

| Category | Exams | Unique Questions | Total Mappings | Live Mocks |
| :--- | ---: | ---: | ---: | ---: |
| SSC, Banking & Railways | 0 | 0 | 0 | 0 |
| SSC | 4 | 5,842 | 11,801 | 251 |
| State PSC, Police & Teaching | 0 | 0 | 0 | 0 |
| Police | 2 | 3,505 | 4,699 | 128 |
| Railways | 2 | 3,830 | 4,829 | 127 |
| Banking | 2 | 2,110 | 3,450 | 95 |
| UPSC & State PSC | 5 | 3,972 | 7,460 | 159 |
| Teaching | 2 | 1,030 | 1,480 | 29 |
| Defence | 1 | 1,000 | 1,000 | 26 |
| Engineering & Medical | 4 | 3,106 | 5,474 | 114 |

_Note: Legacy categories with `0` exams (if listed above) are hidden in the live `/exams` UI. `Unique Questions` counts distinct `question_id`s mapped via `question_exam_map` or linked inside published competitive mocks for that category._

## Top 15 Richest Subjects (Competitive)

| Rank | Category | Exam | Subject | Questions Count | Live Mocks Count |
| ---: | :--- | :--- | :--- | ---: | ---: |
| 1 | SSC | SSC CGL | Quantitative Aptitude | 1,975 | 34 |
| 2 | SSC | SSC CHSL | Quantitative Aptitude | 1,744 | 31 |
| 3 | Railways | RRB NTPC | Mathematics | 1,474 | 0 |
| 4 | SSC | SSC CGL | Reasoning | 1,102 | 22 |
| 5 | SSC | SSC CGL | General Awareness | 948 | 5 |
| 6 | Railways | RRB NTPC | General Intelligence & Reasoning | 896 | 23 |
| 7 | UPSC & State PSC | UPSSSC PET | General Studies & Polity | 848 | 0 |
| 8 | SSC | SSC CHSL | Reasoning | 846 | 21 |
| 9 | Police | UP Police Constable | Numerical & Mental Ability | 813 | 0 |
| 10 | Police | UP Police Constable | Mental Aptitude & Reasoning | 804 | 21 |
| 11 | UPSC & State PSC | UPPSC PCS | General Studies Paper I | 738 | 0 |
| 12 | Railways | RRB NTPC | General Awareness | 691 | 2 |
| 13 | Banking | IBPS PO Prelims | Quantitative Aptitude | 665 | 11 |
| 14 | UPSC & State PSC | UPSSSC PET | Arithmetic, Graphs & DI | 646 | 0 |
| 15 | Banking | IBPS PO Prelims | Reasoning Ability | 618 | 10 |

## Subjects Needing More Questions (< 50 Qs)

### Competitive Exam Subjects (< 50 Qs): 6

| Category | Exam | Subject | Questions Count | Live Mocks Count |
| :--- | :--- | :--- | ---: | ---: |
| UPSC & State PSC | UPPSC PCS | CSAT Paper II | 0 | 0 |
| UPSC & State PSC | UPSC CSE Prelims | CSAT Paper II | 0 | 0 |
| Teaching | CTET Paper I & II | Language I & II | 0 | 0 |
| Teaching | UP TGT / PGT | Subject-Specific Paper | 0 | 0 |
| Engineering & Medical | CUET UG | Languages | 0 | 0 |
| Engineering & Medical | CUET UG | Domain Subjects | 0 | 0 |

### University Subjects (< 50 Qs): 78 of 150

_Summary: 78 university subjects currently have fewer than 50 directly attached questions (see full breakdown table below)._

## Breakdown by Specific Exam & Subject

_Methodology: `Questions Count` counts unique questions mapped to the exam (via `question_exam_map` or its published mocks) that match the subject by `section_name`/`subject`/`chapter_name` aliases or belong to a matched sectional/topic mock. Because some exams share questions across broad subject names (e.g. GK/GS/Polity), per-subject counts can overlap._

| Category | Exam | Subject | Questions Count | Live Mocks Count |
| :--- | :--- | :--- | ---: | ---: |
| SSC | SSC CGL | Reasoning | 1,102 | 22 |
| SSC | SSC CGL | General Awareness | 948 | 5 |
| SSC | SSC CGL | Quantitative Aptitude | 1,975 | 34 |
| SSC | SSC CGL | English Comprehension | 369 | 10 |
| SSC | SSC CHSL | Reasoning | 846 | 21 |
| SSC | SSC CHSL | General Awareness | 571 | 1 |
| SSC | SSC CHSL | Quantitative Aptitude | 1,744 | 31 |
| SSC | SSC CHSL | English Comprehension | 353 | 11 |
| SSC | SSC CPO | Reasoning | 250 | 2 |
| SSC | SSC CPO | GK & General Awareness | 175 | 1 |
| SSC | SSC CPO | Quantitative Aptitude | 349 | 2 |
| SSC | SSC CPO | English Comprehension | 316 | 4 |
| SSC | SSC GD | Reasoning | 376 | 6 |
| SSC | SSC GD | GK & General Awareness | 181 | 0 |
| SSC | SSC GD | Elementary Mathematics | 548 | 0 |
| SSC | SSC GD | English / Hindi | 300 | 0 |
| Police | UP Police Constable | General Knowledge | 581 | 9 |
| Police | UP Police Constable | General Hindi | 450 | 8 |
| Police | UP Police Constable | Numerical & Mental Ability | 813 | 0 |
| Police | UP Police Constable | Mental Aptitude & Reasoning | 804 | 21 |
| Police | UP Police SI / Daroga | General Hindi | 456 | 5 |
| Police | UP Police SI / Daroga | Law / Constitution & GK | 426 | 4 |
| Police | UP Police SI / Daroga | Numerical & Mental Ability | 352 | 0 |
| Police | UP Police SI / Daroga | Mental Aptitude / IQ & Reasoning | 570 | 12 |
| Railways | RRB Group D | General Science | 470 | 6 |
| Railways | RRB Group D | Mathematics | 220 | 0 |
| Railways | RRB Group D | Reasoning | 121 | 2 |
| Railways | RRB Group D | General Awareness & CA | 276 | 0 |
| Railways | RRB NTPC | Mathematics | 1,474 | 0 |
| Railways | RRB NTPC | General Intelligence & Reasoning | 896 | 23 |
| Railways | RRB NTPC | General Awareness | 691 | 2 |
| Banking | IBPS PO Prelims | English Language | 200 | 1 |
| Banking | IBPS PO Prelims | Quantitative Aptitude | 665 | 11 |
| Banking | IBPS PO Prelims | Reasoning Ability | 618 | 10 |
| Banking | SBI PO Prelims | English Language | 150 | 1 |
| Banking | SBI PO Prelims | Quantitative Aptitude | 351 | 6 |
| Banking | SBI PO Prelims | Reasoning Ability | 304 | 5 |
| UPSC & State PSC | UPPSC PCS | General Studies Paper I | 738 | 0 |
| UPSC & State PSC | UPPSC PCS | CSAT Paper II | 0 | 0 |
| UPSC & State PSC | UPPSC RO/ARO Prelims | General Studies | 539 | 1 |
| UPSC & State PSC | UPPSC RO/ARO Prelims | General Hindi | 359 | 4 |
| UPSC & State PSC | UPSC CSE Prelims | General Studies Paper I | 509 | 0 |
| UPSC & State PSC | UPSC CSE Prelims | CSAT Paper II | 0 | 0 |
| UPSC & State PSC | UPSSSC Lekhpal | General Hindi | 450 | 5 |
| UPSC & State PSC | UPSSSC Lekhpal | General Studies & Rural Dev | 401 | 4 |
| UPSC & State PSC | UPSSSC Lekhpal | Computer & IT | 280 | 4 |
| UPSC & State PSC | UPSSSC Lekhpal | UP Special | 275 | 4 |
| UPSC & State PSC | UPSSSC PET | General Studies & Polity | 848 | 0 |
| UPSC & State PSC | UPSSSC PET | Arithmetic, Graphs & DI | 646 | 0 |
| UPSC & State PSC | UPSSSC PET | General Hindi & English | 400 | 3 |
| UPSC & State PSC | UPSSSC PET | Reasoning, Science & CA | 586 | 14 |
| Teaching | CTET Paper I & II | Child Development & Pedagogy | 332 | 4 |
| Teaching | CTET Paper I & II | Language I & II | 0 | 0 |
| Teaching | CTET Paper I & II | Mathematics & EVS (Paper I) | 157 | 0 |
| Teaching | CTET Paper I & II | Maths & Science / Social Studies (Paper II) | 251 | 2 |
| Teaching | UP TGT / PGT | Subject-Specific Paper | 0 | 0 |
| Teaching | UP TGT / PGT | General Studies | 214 | 0 |
| Defence | UPSC CDS | English | 166 | 4 |
| Defence | UPSC CDS | General Knowledge | 253 | 2 |
| Defence | UPSC CDS | Elementary Mathematics | 355 | 0 |
| Engineering & Medical | CUET UG | Languages | 0 | 0 |
| Engineering & Medical | CUET UG | Domain Subjects | 0 | 0 |
| Engineering & Medical | CUET UG | General Test | 50 | 1 |
| Engineering & Medical | GATE | General Aptitude | 484 | 0 |
| Engineering & Medical | GATE | Core Subject & Engineering Mathematics | 232 | 1 |
| Engineering & Medical | JEE Main | Physics | 341 | 5 |
| Engineering & Medical | JEE Main | Chemistry | 311 | 5 |
| Engineering & Medical | JEE Main | Mathematics | 304 | 2 |
| Engineering & Medical | NEET UG | Physics | 351 | 4 |
| Engineering & Medical | NEET UG | Chemistry | 363 | 5 |
| Engineering & Medical | NEET UG | Biology | 369 | 3 |

## Breakdown by University (NEP-2020)

_Methodology: `Questions Count` counts unique questions linked directly to published mocks with `mock_tests.university_subject_id` matching that subject plus any `university_theory_questions` rows._

| Course | Semester | Subject | Questions Count | Live Mocks Count |
| :--- | :--- | :--- | ---: | ---: |
| BA | Semester 1 (theory) | History | 0 | 0 |
| BA | Semester 1 (theory) | Political Science | 0 | 0 |
| BA | Semester 1 (theory) | Sociology | 0 | 0 |
| BA | Semester 1 (theory) | Economics | 0 | 0 |
| BA | Semester 1 (theory) | Geography | 0 | 0 |
| BA | Semester 1 (theory) | Hindi | 0 | 0 |
| BA | Semester 1 (theory) | English | 0 | 0 |
| BA | Semester 2 (mcq) | History | 58 | 3 |
| BA | Semester 2 (mcq) | Political Science | 65 | 3 |
| BA | Semester 2 (mcq) | Sociology | 50 | 2 |
| BA | Semester 2 (mcq) | Economics | 50 | 2 |
| BA | Semester 2 (mcq) | Geography | 50 | 2 |
| BA | Semester 2 (mcq) | Hindi | 50 | 2 |
| BA | Semester 2 (mcq) | English | 50 | 2 |
| BA | Semester 3 (theory) | History | 0 | 0 |
| BA | Semester 3 (theory) | Political Science | 0 | 0 |
| BA | Semester 3 (theory) | Sociology | 0 | 0 |
| BA | Semester 3 (theory) | Economics | 0 | 0 |
| BA | Semester 3 (theory) | Geography | 0 | 0 |
| BA | Semester 3 (theory) | Hindi | 0 | 0 |
| BA | Semester 3 (theory) | English | 0 | 0 |
| BA | Semester 4 (mcq) | History | 50 | 2 |
| BA | Semester 4 (mcq) | Political Science | 50 | 2 |
| BA | Semester 4 (mcq) | Sociology | 50 | 2 |
| BA | Semester 4 (mcq) | Economics | 50 | 2 |
| BA | Semester 4 (mcq) | Geography | 50 | 2 |
| BA | Semester 4 (mcq) | Hindi | 50 | 2 |
| BA | Semester 4 (mcq) | English | 50 | 2 |
| BA | Semester 5 (theory) | History | 0 | 0 |
| BA | Semester 5 (theory) | Political Science | 0 | 0 |
| BA | Semester 5 (theory) | Sociology | 0 | 0 |
| BA | Semester 5 (theory) | Economics | 0 | 0 |
| BA | Semester 5 (theory) | Geography | 0 | 0 |
| BA | Semester 5 (theory) | Hindi | 0 | 0 |
| BA | Semester 5 (theory) | English | 0 | 0 |
| BA | Semester 6 (mcq) | History | 50 | 2 |
| BA | Semester 6 (mcq) | Political Science | 50 | 2 |
| BA | Semester 6 (mcq) | Sociology | 50 | 2 |
| BA | Semester 6 (mcq) | Economics | 50 | 2 |
| BA | Semester 6 (mcq) | Geography | 50 | 2 |
| BA | Semester 6 (mcq) | Hindi | 50 | 2 |
| BA | Semester 6 (mcq) | English | 50 | 2 |
| B.Sc. | Semester 1 (theory) | Physics | 0 | 0 |
| B.Sc. | Semester 1 (theory) | Chemistry | 0 | 0 |
| B.Sc. | Semester 1 (theory) | Mathematics | 0 | 0 |
| B.Sc. | Semester 1 (theory) | Botany | 0 | 0 |
| B.Sc. | Semester 1 (theory) | Zoology | 0 | 0 |
| B.Sc. | Semester 1 (theory) | Computer Science | 0 | 0 |
| B.Sc. | Semester 2 (mcq) | Physics | 65 | 3 |
| B.Sc. | Semester 2 (mcq) | Chemistry | 50 | 2 |
| B.Sc. | Semester 2 (mcq) | Mathematics | 62 | 3 |
| B.Sc. | Semester 2 (mcq) | Botany | 50 | 2 |
| B.Sc. | Semester 2 (mcq) | Zoology | 50 | 2 |
| B.Sc. | Semester 2 (mcq) | Computer Science | 50 | 2 |
| B.Sc. | Semester 3 (theory) | Physics | 0 | 0 |
| B.Sc. | Semester 3 (theory) | Chemistry | 0 | 0 |
| B.Sc. | Semester 3 (theory) | Mathematics | 0 | 0 |
| B.Sc. | Semester 3 (theory) | Botany | 0 | 0 |
| B.Sc. | Semester 3 (theory) | Zoology | 0 | 0 |
| B.Sc. | Semester 3 (theory) | Computer Science | 0 | 0 |
| B.Sc. | Semester 4 (mcq) | Physics | 50 | 2 |
| B.Sc. | Semester 4 (mcq) | Chemistry | 50 | 2 |
| B.Sc. | Semester 4 (mcq) | Mathematics | 50 | 2 |
| B.Sc. | Semester 4 (mcq) | Botany | 50 | 2 |
| B.Sc. | Semester 4 (mcq) | Zoology | 50 | 2 |
| B.Sc. | Semester 4 (mcq) | Computer Science | 50 | 2 |
| B.Sc. | Semester 5 (theory) | Physics | 0 | 0 |
| B.Sc. | Semester 5 (theory) | Chemistry | 0 | 0 |
| B.Sc. | Semester 5 (theory) | Mathematics | 0 | 0 |
| B.Sc. | Semester 5 (theory) | Botany | 0 | 0 |
| B.Sc. | Semester 5 (theory) | Zoology | 0 | 0 |
| B.Sc. | Semester 5 (theory) | Computer Science | 0 | 0 |
| B.Sc. | Semester 6 (mcq) | Physics | 50 | 2 |
| B.Sc. | Semester 6 (mcq) | Chemistry | 50 | 2 |
| B.Sc. | Semester 6 (mcq) | Mathematics | 50 | 2 |
| B.Sc. | Semester 6 (mcq) | Botany | 50 | 2 |
| B.Sc. | Semester 6 (mcq) | Zoology | 50 | 2 |
| B.Sc. | Semester 6 (mcq) | Computer Science | 50 | 2 |
| BCA | Semester 1 (theory) | C Programming | 0 | 0 |
| BCA | Semester 1 (theory) | Computer Fundamentals | 0 | 0 |
| BCA | Semester 1 (theory) | Discrete Mathematics | 0 | 0 |
| BCA | Semester 1 (theory) | Business Communication | 0 | 0 |
| BCA | Semester 2 (mcq) | C++ Programming | 61 | 3 |
| BCA | Semester 2 (mcq) | Data Structures | 59 | 3 |
| BCA | Semester 2 (mcq) | Digital Electronics | 65 | 3 |
| BCA | Semester 2 (mcq) | Financial Accounting | 50 | 2 |
| BCA | Semester 3 (theory) | DBMS (Database Management) | 0 | 0 |
| BCA | Semester 3 (theory) | Operating Systems | 0 | 0 |
| BCA | Semester 3 (theory) | Computer Architecture | 0 | 0 |
| BCA | Semester 3 (theory) | Numerical Methods | 0 | 0 |
| BCA | Semester 4 (mcq) | Computer Networks | 65 | 3 |
| BCA | Semester 4 (mcq) | Java Programming | 65 | 3 |
| BCA | Semester 4 (mcq) | Software Engineering | 25 | 1 |
| BCA | Semester 4 (mcq) | Web Technologies | 63 | 3 |
| BCA | Semester 5 (theory) | Python Programming | 0 | 0 |
| BCA | Semester 5 (theory) | Design & Analysis of Algorithms | 0 | 0 |
| BCA | Semester 5 (theory) | Unix & Shell Programming | 0 | 0 |
| BCA | Semester 5 (theory) | Cyber Security | 0 | 0 |
| BCA | Semester 6 (mcq) | Cloud Computing | 25 | 1 |
| BCA | Semester 6 (mcq) | Artificial Intelligence | 50 | 2 |
| BCA | Semester 6 (mcq) | Data Mining & Warehousing | 50 | 2 |
| BCA | Semester 6 (mcq) | Management Information Systems | 50 | 2 |
| B.Com. | Semester 1 (theory) | Financial Accounting | 0 | 0 |
| B.Com. | Semester 1 (theory) | Business Law | 0 | 0 |
| B.Com. | Semester 1 (theory) | Business Economics | 0 | 0 |
| B.Com. | Semester 1 (theory) | Business Organization | 0 | 0 |
| B.Com. | Semester 2 (mcq) | Business Management | 63 | 3 |
| B.Com. | Semester 2 (mcq) | Marketing | 50 | 2 |
| B.Com. | Semester 2 (mcq) | Financial Accounting II | 57 | 3 |
| B.Com. | Semester 2 (mcq) | E-Commerce | 50 | 2 |
| B.Com. | Semester 3 (theory) | Company Law | 0 | 0 |
| B.Com. | Semester 3 (theory) | Cost Accounting | 0 | 0 |
| B.Com. | Semester 3 (theory) | Business Regulatory Framework | 0 | 0 |
| B.Com. | Semester 3 (theory) | Business Statistics | 0 | 0 |
| B.Com. | Semester 4 (mcq) | Income Tax Law & Accounts | 50 | 2 |
| B.Com. | Semester 4 (mcq) | Entrepreneurship | 50 | 2 |
| B.Com. | Semester 4 (mcq) | Marketing Management | 50 | 2 |
| B.Com. | Semester 4 (mcq) | Digital Marketing | 50 | 2 |
| B.Com. | Semester 5 (theory) | Corporate Accounting | 0 | 0 |
| B.Com. | Semester 5 (theory) | Goods & Services Tax (GST) | 0 | 0 |
| B.Com. | Semester 5 (theory) | Principles of Insurance | 0 | 0 |
| B.Com. | Semester 5 (theory) | Monetary Theory & Banking | 0 | 0 |
| B.Com. | Semester 6 (mcq) | Accounting for Managers | 50 | 2 |
| B.Com. | Semester 6 (mcq) | Auditing | 50 | 2 |
| B.Com. | Semester 6 (mcq) | Financial Markets | 50 | 2 |
| B.Com. | Semester 6 (mcq) | Human Resource Management | 50 | 2 |
| BBA | Semester 1 (theory) | Principles of Management | 0 | 0 |
| BBA | Semester 1 (theory) | Business Economics | 0 | 0 |
| BBA | Semester 1 (theory) | Financial Accounting | 0 | 0 |
| BBA | Semester 1 (theory) | Business Statistics | 0 | 0 |
| BBA | Semester 2 (mcq) | Organizational Behaviour | 64 | 3 |
| BBA | Semester 2 (mcq) | Business Environment | 50 | 2 |
| BBA | Semester 2 (mcq) | Marketing | 63 | 3 |
| BBA | Semester 2 (mcq) | Business Communication | 50 | 2 |
| BBA | Semester 3 (theory) | Cost & Management Accounting | 0 | 0 |
| BBA | Semester 3 (theory) | Human Resource Management | 0 | 0 |
| BBA | Semester 3 (theory) | Business Law | 0 | 0 |
| BBA | Semester 3 (theory) | Operations Management | 0 | 0 |
| BBA | Semester 4 (mcq) | Financial Management | 50 | 2 |
| BBA | Semester 4 (mcq) | Research Methodology | 50 | 2 |
| BBA | Semester 4 (mcq) | Consumer Behaviour | 50 | 2 |
| BBA | Semester 4 (mcq) | Management Information Systems | 50 | 2 |
| BBA | Semester 5 (theory) | Strategic Management | 0 | 0 |
| BBA | Semester 5 (theory) | Entrepreneurship | 0 | 0 |
| BBA | Semester 5 (theory) | International Business | 0 | 0 |
| BBA | Semester 5 (theory) | Labour Law | 0 | 0 |
| BBA | Semester 6 (mcq) | Corporate Governance & Ethics | 25 | 1 |
| BBA | Semester 6 (mcq) | Project Management | 50 | 2 |
| BBA | Semester 6 (mcq) | Digital Marketing | 50 | 2 |
| BBA | Semester 6 (mcq) | E-Business Strategy | 50 | 2 |
