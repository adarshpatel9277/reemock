# ReeMock Content Production Progress

## Rollout Checklist (Steps 0 – 12)
- [x] **Step 0** — DONE: `scripts/validate-and-import.mjs`, `scripts/build-tests-from-bank.mjs`, `#25 Admin Syllabus Coverage Tracker` (`/admin/coverage`), target exam bootstrap (`ssc-cgl`, `ssc-chsl`, `rrb-ntpc`, `up-police`, `upsssc-pet`), and PostgREST pagination + `/mocks` bank count fixes.
- [x] **Step 1** — DONE: `content/batches/batch-001.json` (Quant Part 1 — 50/50 valid, 50 synced in DB, 200 exam mappings)
- [x] **Step 2** — DONE: `content/batches/batch-002.json` (Quant Part 2 — 50/50 inserted, 0 dupes, 200 exam mappings)
- [x] **Step 3** — DONE: `content/batches/batch-003.json` (Reasoning Part 1 — 50/50 inserted, 0 dupes, 200 exam mappings)
- [x] **Step 4** — DONE: `content/batches/batch-004.json` (Reasoning Part 2 — 50/50 inserted, 0 dupes, 200 exam mappings)
- [x] **Step 5** — DONE: `content/batches/batch-005.json` (General Knowledge Part 1 — 50/50 inserted, 0 dupes, 200 exam mappings)
- [x] **Step 6** — DONE: `content/batches/batch-006.json` (Geography & UP Special GK — 50/50 inserted, 0 dupes, 200 exam mappings incl. `upsssc-pet`)
- [x] **Step 7** — DONE: `content/batches/batch-007.json` (General Science — 50/50 inserted, 0 dupes, 200 exam mappings incl. `upsssc-pet`)
- [x] **Step 8** — DONE: `content/batches/batch-008.json` (English Language — 50/50 inserted, 0 dupes, 100 exam mappings)
- [x] **Step 9** — DONE (`content/batches/batch-009.json` — General Hindi — 50 Inserted, 0 Duplicates, Mapped: up-police, upsssc-pet)
- [x] **Step 10** — DONE (`content/batches/batch-010.json` — Computer Awareness & Static GK — 50 Inserted, 0 Duplicates, Mapped: ssc-cgl, ssc-chsl, rrb-ntpc, up-police)
- [x] **Step 11** — DONE (`node scripts/build-tests-from-bank.mjs`: 48 target tests verified — 40 created, 8 reused idempotently: 3 Full Mocks + 15 Sectional + 30 Topic-Wise)
- [x] **Step 12** — DONE (`npx eslint src` = 0 errors, `npm run build` = 0 errors; Live DB verified: `993` published questions, `3,683` exam mappings, `90` published tests, Batches `#001..#010` completed)

## Milestone 2D Expansion (Batches #011 – #041 Complete — 2,542 Verified Bilingual Questions)
- [x] **Milestone 2D Target (2,500+ Questions)** — **ACHIEVED (`2,542` live published bilingual EN + HI MCQs in Supabase; `11,829` `question_exam_map` mappings across `22` active exams; `90` published tests: `8` Full Mocks, `26` Sectional Tests, `56` Topic-Wise Tests; `20` sections / `211` chapters; `0` invalid, `0` duplicates across Batches `#011..#041`)**
- [x] **Batches #011 – #015** (`+250` Qs: Quant Arithmetic & DI, Reasoning Puzzles/Blood Relations/Syllogism, Indian Polity & Moolvidhi, NCERT General Science, English Comprehension)
- [x] **Batches #016 – #020** (`+250` Qs: General Hindi Rasa/Chhand/Alankar, History/Geography/Economy, UP Special & Rural Development, Computer & IT, University NEP-2020 Core)
- [x] **Batches #021 – #025** (`+250` Qs: Geometry/Algebra/Trigonometry, Number System/HCF-LCM/Percentage, Direction/Clock/Ranking/Dice, Speed/Profit-Loss/CI, Static GK/Space/Defence/Environment)
- [x] **Batches #026 – #030** (`+250` Qs: Banking Awareness & Quant, Child Development & Pedagogy/EVS, JEE/NEET Physics & Chemistry Numericals, General Hindi Sandhi/Samas/Idioms, English Phrasal Verbs/Vocab)
- [x] **Batches #031 – #035** (`+250` Qs: Statistics/Coordinate Geometry/AP, Mirror Clocks/Venn/Series, UPSC/PCS Constitutional Doctrines & History, Defence/Security & Quant, Markup/Power/Series/Speed)
- [x] **Batches #036 – #041** (`+300` Qs: Weighted Averages/GP/Half-Yearly CI, Indian Railways/Transport & Science, CS/Commerce NEP-2020 Part 2, Biology/Chemistry/Physics NCERT Revision, Hindi Patra Lekhan/Viram Chinh & UP GK, Grand Master Digital India & Aptitude Finale)

## PART 1 COMPLETE — In-Context PYQ Year Switcher & PYQ / Current Affairs Seeding
- [x] **Phase A** — DONE: `ExplorerModeView.jsx` + `explorerData.js` + `/exams/[category]/[exam]` + `/university/[course]/[semester]` upgraded with URL-synced `Mock Tests | PYQ (Year-Wise) | Subjects` mode tabs, curated mock limits (`6/6/4` + `View More`), and One-Tap Year Pills (`All | 2025 | 2024 | 2023 | 2022 | 2021`); fixed plain-object slot indexing bug in `[subject]/page.jsx`.
- [x] **Phase B** — DONE: `scripts/seed-pyq-and-ca.mjs` executed twice cleanly (100% idempotent): `31` Year-Wise PYQ CBT papers + `31` protected PDFs uploaded to `pyq-pdfs` bucket (`17` Competitive across `SSC CGL`, `SSC CHSL`, `UP Police SI`, `UP Police Constable`, `RRB NTPC`, `UPSSSC PET`; `14` University NEP-2020 across `BCA Sem 2/4`, `B.Sc. Sem 2`, `B.A. Sem 2`, `B.Com. Sem 2`, `B.B.A. Sem 2`), `3` playable Daily Current Affairs Mini Quizzes, and `16` Current Affairs capsules (`daily`/`weekly`/`monthly`).
- [x] **Phase C** — DONE (`TS_FILES_FOUND=0`, `npx eslint src scripts/seed-pyq-and-ca.mjs` = `0` errors, `npm run build` = `0` errors). **PART 1 COMPLETE**

## Milestone 2E Expansion (Batches #042 – #091: +2,500 Qs -> 5,042+ Target)
- [x] **Wave 1 (Batches #042 – #051)** — DONE: Quantitative Aptitude (`+500` inserted, `0` invalid, `0` dupes, `2,500` exam mappings -> `3,042` total)
- [x] **Wave 2 (Batches #052 – #061)** — DONE: Reasoning & Data Sufficiency (`+500` inserted, `0` invalid, `0` dupes, `2,500` exam mappings -> `3,542` total)
- [x] **Wave 3 (Batches #062 – #071)** — DONE: Polity, History, Geo, Economy, Physics/Chem/Bio, UP GK, General Hindi 1 & 2, English (`+500` inserted, `0` invalid, `0` dupes, `2,500` exam mappings -> `4,042` total)
- [x] **Wave 4 (Batches #072 – #081)** — DONE: University NEP-2020 Core — BCA/CS, B.Sc., B.Com., B.B.A., B.A. (`+500` inserted, `0` invalid, `0` dupes, `1,500` exam mappings -> `4,542` total)
- [x] **Wave 5 (Batches #082 – #091)** — DONE: Teaching/CTET, JEE/GATE Physics, GATE CS, NEET Bio, Defence/CDS, Banking Quant & Awareness, Computer/Cyber, UPPSC/UPSC GS, Grand Master Revision (`+500` inserted, `0` invalid, `0` dupes, `1,900` exam mappings -> `5,042+` total)
- [x] **Milestone 2E Target (5,000+ Questions)** — **ACHIEVED (`5,042` published unique bilingual EN + HI MCQs in Supabase across Batches `#001..#091`; `22,729` `question_exam_map` mappings across all `22` active exams; `733` published tests across Full Mocks, Sectional Tests, Topic-Wise Tests, Year-Wise PYQ Mocks & Daily Current Affairs Quizzes; `31` PYQ PDFs; `16` Current Affairs capsules; `9` Hindi topic test UI labels normalized cleanly to English)**

## Verified Batch Import Log
| Timestamp (UTC) | Batch File | Mode | Total | Valid | Invalid | Duplicates Skipped | Inserted | Mapped Exams |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| 2026-12-11T17:29:55.154Z | `content/batches/batch-001.json` | `published` | 50 | 50 | 0 | 0 | 50 | 0 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T17:52:19.633Z | `content/batches/batch-001.json` | `published` | 50 | 50 | 0 | 50 | 0 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T17:58:05.306Z | `content/batches/batch-002.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T17:58:10.034Z | `content/batches/batch-003.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T18:02:22.903Z | `content/batches/batch-004.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T18:06:06.792Z | `content/batches/batch-005.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`ssc-cgl`, `ssc-chsl`) |
| 2026-12-11T18:06:13.550Z | `content/batches/batch-006.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`, `uppsc-pcs`) |
| 2026-12-11T18:06:25.012Z | `content/batches/batch-007.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`, `uppsc-pcs`) |
| 2026-12-11T18:17:40.645Z | `content/batches/batch-008.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`, `uppsc-pcs`) |
| 2026-12-11T18:17:44.144Z | `content/batches/batch-009.json` | `published` | 50 | 50 | 0 | 0 | 50 | 190 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`, `uppsc-pcs`) |
| 2026-12-11T18:18:12.500Z | `content/batches/batch-010.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T18:46:35.384Z | `content/batches/batch-001.json` | `published` | 50 | 50 | 0 | 50 | 0 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T18:49:57.628Z | `content/batches/batch-002.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T18:54:38.321Z | `content/batches/batch-003.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T19:02:25.882Z | `content/batches/batch-004.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T19:06:54.426Z | `content/batches/batch-005.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T19:09:37.891Z | `content/batches/batch-006.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `up-police`, `upsssc-pet`) |
| 2026-12-11T19:12:55.880Z | `content/batches/batch-007.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `up-police`, `upsssc-pet`) |
| 2026-12-11T18:46:35.384Z | `content/batches/batch-001.json` | `published` | 50 | 50 | 0 | 50 | 0 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T18:49:57.628Z | `content/batches/batch-002.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T18:54:38.321Z | `content/batches/batch-003.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T19:02:25.882Z | `content/batches/batch-004.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T19:06:54.426Z | `content/batches/batch-005.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-11T19:09:37.891Z | `content/batches/batch-006.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `up-police`, `upsssc-pet`) |
| 2026-12-13T03:08:04.144Z | `content/batches/batch-008.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`ssc-cgl`, `ssc-chsl`) |
| 2026-12-13T03:12:03.323Z | `content/batches/batch-009.json` | `published` | 50 | 50 | 0 | 0 | 50 | 0 links (`up-police`, `upsssc-pet`) |
| 2026-12-13T03:13:49.082Z | `content/batches/batch-009.json` | `published` | 50 | 50 | 0 | 50 | 0 | 100 links (`up-police`, `upsssc-pet`) |
| 2026-12-13T03:15:03.194Z | `content/batches/batch-010.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-14T02:51:03.336Z | `content/batches/batch-011.json` | `published` | 50 | 50 | 0 | 0 | 50 | 300 links (`ibps-po-prelims`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-gd`, `up-police`) |
| 2026-12-14T02:58:24.446Z | `content/batches/batch-012.json` | `published` | 50 | 50 | 0 | 0 | 50 | 300 links (`ibps-po-prelims`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`, `up-police-si`) |
| 2026-12-14T03:05:24.687Z | `content/batches/batch-013.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ssc-cgl`, `up-police`, `up-police-si`, `uppsc-ro-aro`, `upsssc-pet`) |
| 2026-12-14T03:06:06.009Z | `content/batches/batch-014.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `up-police`, `upsssc-pet`) |
| 2026-12-14T03:07:32.688Z | `content/batches/batch-015.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ibps-po-prelims`, `sbi-po-prelims`, `ssc-cgl`, `ssc-chsl`, `ssc-cpo`) |
| 2026-12-14T03:15:00.597Z | `content/batches/batch-016.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`up-police`, `up-police-si`, `uppsc-ro-aro`, `upsssc-lekhpal`, `upsssc-pet`) |
| 2026-12-14T03:18:05.427Z | `content/batches/batch-017.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `uppsc-ro-aro`, `upsssc-pet`) |
| 2026-12-14T03:18:19.166Z | `content/batches/batch-018.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`up-police`, `up-police-si`, `uppsc-ro-aro`, `upsssc-lekhpal`, `upsssc-pet`) |
| 2026-12-14T16:53:49.357Z | `content/batches/batch-019.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ibps-po-prelims`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police-si`) |
| 2026-12-14T16:53:58.332Z | `content/batches/batch-020.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `ssc-cgl`, `ssc-chsl`) |
| 2026-12-14T16:57:00.287Z | `content/batches/batch-021.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-cpo`, `upsssc-pet`) |
| 2026-12-14T16:57:11.221Z | `content/batches/batch-022.json` | `published` | 50 | 50 | 0 | 0 | 50 | 300 links (`ibps-po-prelims`, `rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-gd`) |
| 2026-12-14T16:59:52.881Z | `content/batches/batch-023.json` | `published` | 50 | 50 | 0 | 0 | 50 | 300 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-gd`, `up-police`, `up-police-si`) |
| 2026-12-14T17:00:03.134Z | `content/batches/batch-024.json` | `published` | 50 | 50 | 0 | 0 | 50 | 300 links (`ibps-po-prelims`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-gd`, `up-police`) |
| 2026-12-14T17:00:19.963Z | `content/batches/batch-025.json` | `published` | 50 | 50 | 0 | 0 | 50 | 350 links (`rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-gd`, `up-police`, `upsc-cds`) |
| 2026-12-14T17:02:00.037Z | `content/batches/batch-026.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ibps-po-prelims`, `rrb-ntpc`, `sbi-po-prelims`, `ssc-cgl`, `ssc-chsl`) |
| 2026-12-14T17:05:34.034Z | `content/batches/batch-027.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`ctet`, `cuet-ug`, `up-tgt-pgt`) |
| 2026-12-14T17:05:41.131Z | `content/batches/batch-028.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`cuet-ug`, `gate-2026`, `jee-main`, `neet-ug`, `rrb-ntpc`) |
| 2026-12-14T17:06:46.971Z | `content/batches/batch-029.json` | `published` | 50 | 50 | 0 | 0 | 50 | 300 links (`ctet`, `up-police`, `up-police-si`, `uppsc-ro-aro`, `upsssc-lekhpal`, `upsssc-pet`) |
| 2026-12-14T17:07:14.123Z | `content/batches/batch-030.json` | `published` | 50 | 50 | 0 | 0 | 50 | 300 links (`ibps-po-prelims`, `sbi-po-prelims`, `ssc-cgl`, `ssc-chsl`, `ssc-cpo`, `upsc-cds`) |
| 2026-12-14T17:11:15.839Z | `content/batches/batch-031.json` | `published` | 50 | 50 | 0 | 0 | 50 | 300 links (`cuet-ug`, `jee-main`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `upsssc-pet`) |
| 2026-12-14T17:11:28.650Z | `content/batches/batch-032.json` | `published` | 50 | 50 | 0 | 0 | 50 | 300 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-gd`, `up-police`, `up-police-si`) |
| 2026-12-14T17:13:09.047Z | `content/batches/batch-033.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ssc-cgl`, `uppsc-pcs`, `uppsc-ro-aro`, `upsc-cse-prelims`) |
| 2026-12-14T17:13:17.114Z | `content/batches/batch-034.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ssc-cpo`, `ssc-gd`, `up-police`, `up-police-si`, `upsc-cds`) |
| 2026-12-14T17:41:23.869Z | `content/batches/batch-035.json` | `published` | 50 | 50 | 0 | 0 | 50 | 300 links (`rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`, `upsssc-pet`) |
| 2026-12-14T17:42:49.387Z | `content/batches/batch-036.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ibps-po-prelims`, `sbi-po-prelims`, `ssc-cgl`, `ssc-chsl`) |
| 2026-12-14T17:43:39.641Z | `content/batches/batch-037.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `ssc-gd`, `upsssc-pet`) |
| 2026-12-14T17:54:42.736Z | `content/batches/batch-038.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`cuet-ug`, `gate-2026`, `ibps-po-prelims`, `ssc-cgl`, `ssc-chsl`) |
| 2026-12-14T17:56:17.858Z | `content/batches/batch-039.json` | `published` | 50 | 50 | 0 | 0 | 50 | 300 links (`neet-ug`, `rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `up-police`, `upsssc-pet`) |
| 2026-12-14T17:58:06.844Z | `content/batches/batch-040.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`up-police`, `up-police-si`, `uppsc-ro-aro`, `upsssc-lekhpal`, `upsssc-pet`) |
| 2026-12-14T17:59:14.657Z | `content/batches/batch-041.json` | `published` | 50 | 50 | 0 | 0 | 50 | 300 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-gd`, `up-police`, `upsssc-pet`) |
| 2026-12-15T13:16:00.903Z | `content/batches/batch-042.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`, `upsssc-pet`) |
| 2026-12-15T13:16:07.024Z | `content/batches/batch-043.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ibps-po-prelims`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-15T13:16:12.465Z | `content/batches/batch-044.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ibps-po-prelims`, `rrb-ntpc`, `sbi-po-prelims`, `ssc-cgl`, `ssc-chsl`) |
| 2026-12-15T13:16:18.704Z | `content/batches/batch-045.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`, `upsssc-pet`) |
| 2026-12-15T13:16:25.743Z | `content/batches/batch-046.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-gd`, `up-police`) |
| 2026-12-15T13:16:32.472Z | `content/batches/batch-047.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-gd`, `up-police-si`) |
| 2026-12-15T13:16:37.424Z | `content/batches/batch-048.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`cuet-ug`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `upsssc-pet`) |
| 2026-12-15T13:16:43.656Z | `content/batches/batch-049.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`cuet-ug`, `gate-2026`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`) |
| 2026-12-15T13:16:49.106Z | `content/batches/batch-050.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-cpo`, `upsc-cds`) |
| 2026-12-15T13:16:54.382Z | `content/batches/batch-051.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `upsc-cds`, `upsssc-pet`) |
| 2026-12-15T13:22:53.601Z | `content/batches/batch-052.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ibps-po-prelims`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-15T13:23:01.124Z | `content/batches/batch-053.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-gd`, `up-police`) |
| 2026-12-15T13:23:08.173Z | `content/batches/batch-054.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ibps-po-prelims`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police-si`) |
| 2026-12-15T13:23:16.486Z | `content/batches/batch-055.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ibps-po-prelims`, `rrb-ntpc`, `sbi-po-prelims`, `ssc-cgl`, `up-police-si`) |
| 2026-12-15T13:23:24.173Z | `content/batches/batch-056.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ibps-po-prelims`, `ssc-cgl`, `ssc-chsl`, `up-police`, `upsssc-pet`) |
| 2026-12-15T13:23:31.691Z | `content/batches/batch-057.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police-si`, `upsssc-pet`) |
| 2026-12-15T13:23:39.582Z | `content/batches/batch-058.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-gd`, `up-police`) |
| 2026-12-15T13:23:45.932Z | `content/batches/batch-059.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ibps-po-prelims`, `rrb-ntpc`, `sbi-po-prelims`, `ssc-cgl`, `up-police-si`) |
| 2026-12-15T13:23:52.804Z | `content/batches/batch-060.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `up-police`) |
| 2026-12-15T13:24:01.607Z | `content/batches/batch-061.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ibps-po-prelims`, `sbi-po-prelims`, `ssc-cgl`, `up-police-si`, `upsssc-pet`) |
| 2026-12-15T13:27:45.619Z | `content/batches/batch-062.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ssc-cgl`, `ssc-chsl`, `up-police-si`, `uppsc-pcs`, `upsc-cds`) |
| 2026-12-15T13:27:53.787Z | `content/batches/batch-063.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `uppsc-pcs`, `upsssc-pet`) |
| 2026-12-15T13:28:03.062Z | `content/batches/batch-064.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `uppsc-ro-aro`, `upsssc-pet`) |
| 2026-12-15T13:28:10.220Z | `content/batches/batch-065.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ibps-po-prelims`, `sbi-po-prelims`, `ssc-cgl`, `uppsc-pcs`, `upsssc-pet`) |
| 2026-12-15T13:28:18.737Z | `content/batches/batch-066.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `up-police`, `upsc-cds`) |
| 2026-12-15T13:28:24.977Z | `content/batches/batch-067.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`neet-ug`, `rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `upsssc-pet`) |
| 2026-12-15T13:28:31.065Z | `content/batches/batch-068.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`up-police`, `up-police-si`, `uppsc-ro-aro`, `upsssc-lekhpal`, `upsssc-pet`) |
| 2026-12-15T13:28:38.611Z | `content/batches/batch-069.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`up-police`, `up-police-si`, `uppsc-ro-aro`, `upsssc-lekhpal`, `upsssc-pet`) |
| 2026-12-15T13:28:46.419Z | `content/batches/batch-070.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ctet`, `up-police`, `up-police-si`, `uppsc-ro-aro`, `upsssc-lekhpal`) |
| 2026-12-15T13:28:54.426Z | `content/batches/batch-071.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ibps-po-prelims`, `ssc-cgl`, `ssc-chsl`, `ssc-cpo`, `upsc-cds`) |
| 2026-12-15T13:55:26.726Z | `content/batches/batch-072.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `gate-2026`, `ssc-cgl`) |
| 2026-12-15T13:55:34.252Z | `content/batches/batch-073.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `gate-2026`, `ibps-po-prelims`) |
| 2026-12-15T13:55:41.477Z | `content/batches/batch-074.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `gate-2026`, `ssc-chsl`) |
| 2026-12-15T13:55:48.261Z | `content/batches/batch-075.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `gate-2026`, `jee-main`) |
| 2026-12-15T13:55:57.740Z | `content/batches/batch-076.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `jee-main`, `neet-ug`) |
| 2026-12-15T13:56:07.269Z | `content/batches/batch-077.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `jee-main`, `neet-ug`) |
| 2026-12-15T13:56:23.754Z | `content/batches/batch-078.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `ibps-po-prelims`, `sbi-po-prelims`) |
| 2026-12-15T13:56:32.859Z | `content/batches/batch-079.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `ibps-po-prelims`, `ssc-cgl`) |
| 2026-12-15T13:56:39.517Z | `content/batches/batch-080.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `uppsc-pcs`, `upsc-cse-prelims`) |
| 2026-12-15T13:56:46.894Z | `content/batches/batch-081.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `uppsc-ro-aro`, `upsssc-pet`) |
| 2026-12-15T14:13:14.185Z | `content/batches/batch-082.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`ctet`, `cuet-ug`, `up-tgt-pgt`) |
| 2026-12-15T14:13:23.508Z | `content/batches/batch-083.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `gate-2026`, `jee-main`) |
| 2026-12-15T14:13:35.561Z | `content/batches/batch-084.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `gate-2026`, `ssc-cgl`) |
| 2026-12-15T14:13:45.372Z | `content/batches/batch-085.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `neet-ug`, `rrb-ntpc`) |
| 2026-12-15T14:13:54.918Z | `content/batches/batch-086.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`up-police-si`, `upsc-cds`, `upsc-cse-prelims`) |
| 2026-12-15T14:14:06.441Z | `content/batches/batch-087.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ibps-po-prelims`, `rrb-ntpc`, `sbi-po-prelims`, `ssc-cgl`) |
| 2026-12-15T14:14:19.644Z | `content/batches/batch-088.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ibps-po-prelims`, `sbi-po-prelims`, `uppsc-pcs`, `upsssc-pet`) |
| 2026-12-15T14:14:26.761Z | `content/batches/batch-089.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`ibps-po-prelims`, `rrb-ntpc`, `sbi-po-prelims`, `ssc-cgl`, `ssc-chsl`) |
| 2026-12-15T14:14:32.965Z | `content/batches/batch-090.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`uppsc-pcs`, `uppsc-ro-aro`, `upsc-cse-prelims`, `upsssc-lekhpal`) |
| 2026-12-15T14:14:39.885Z | `content/batches/batch-091.json` | `published` | 50 | 50 | 0 | 0 | 50 | 300 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-gd`, `up-police`, `upsssc-pet`) |
| 2026-12-15T15:55:41.800Z | `content/batches/batch-092.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`up-police`, `up-police-si`, `upsssc-pet`) |
| 2026-12-15T15:55:56.351Z | `content/batches/batch-093.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`up-police-si`, `upsssc-lekhpal`, `upsssc-pet`) |
| 2026-12-15T15:56:10.185Z | `content/batches/batch-094.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`cuet-ug`, `gate-2026`, `jee-main`, `neet-ug`) |
| 2026-12-15T15:56:17.550Z | `content/batches/batch-095.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `neet-ug`, `ssc-cgl`) |
| 2026-12-15T15:56:25.384Z | `content/batches/batch-096.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`ctet`, `cuet-ug`, `up-tgt-pgt`) |
| 2026-12-15T15:56:32.903Z | `content/batches/batch-097.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `uppsc-pcs`, `upsc-cse-prelims`) |
| 2026-12-15T15:56:40.812Z | `content/batches/batch-098.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`cuet-ug`, `gate-2026`, `ibps-po-prelims`, `sbi-po-prelims`) |

## 2026 Official Pattern Alignment & University NEP-2020 Even-Semester Rollout

- **Targeted Question Expansion (Batches `#092`–`#098`, +350 Qs -> `5,392` published unique bilingual Qs)**:
  - `#092` (`50` Qs): UP Police SI / Daroga 2026 (BNS / BNSS / BSA / Moolvidhi) -> `up-police-si`, `up-police`, `upsssc-pet`
  - `#093` (`50` Qs): UPSSSC Lekhpal Revised 2026 (Land Units, DI, Rural Dev) -> `upsssc-lekhpal`, `upsssc-pet`, `up-police-si`
  - `#094` (`50` Qs): JEE / NEET Chemistry Booster -> `neet-ug`, `jee-main`, `cuet-ug`, `gate-2026`
  - `#095` (`50` Qs): NEET NCERT Biology Booster -> `neet-ug`, `cuet-ug`, `ssc-cgl`
  - `#096` (`50` Qs): CTET Paper I & II 2026 (EVS, Math Pedagogy, Language Pedagogy) -> `ctet`, `up-tgt-pgt`, `cuet-ug`
  - `#097` (`50` Qs): University B.A. NEP-2020 Core (Sociology, Geography, English Lit, Hindi Lit) -> `cuet-ug`, `uppsc-pcs`, `upsc-cse-prelims`
  - `#098` (`50` Qs): University B.C.A. / B.Com. / B.B.A. NEP-2020 Core II (AI, Cloud, Data Mining, MIS, Income Tax, Auditing, Research Methodology, Financial Management) -> `cuet-ug`, `gate-2026`, `ibps-po-prelims`, `sbi-po-prelims`
- **Cross-Exam Shared Pool Sync (`scripts/cross-map-pools.mjs`)**: Added `2,345` `#17 question_exam_map` cross-mappings (bringing total `question_exam_map` rows to `25,943`) without duplicating question rows.
- **2026 Competitive & NEP-2020 University Test Assembly (`scripts/align-2026-mocks-and-university.mjs`)**:
  - Updated `22` existing unattempted mocks and created `6` new Tier-2 / Paper-II / 2026 Full Mocks (`28` aligned Full Mocks + synced `exams.pattern_json` across all 22 exams while keeping the 4 attempted legacy mocks untouched).
  - Created `124` playable Even-Semester (`Sem 2, 4, 6`, `+2 / 0 neg`, `30 min`) bilingual MCQ slot tests (`Slot #001` across **75/75** University Even-Semester subjects + `Slot #002` across `49` high-pool subjects).
  - Live verified totals: `5,392` published unique questions | `25,943` `question_exam_map` rows | `863` total `mock_tests` (`725` competitive + `138` university) | `0` empty tests | `0` Hindi characters in `mock_tests.title`/`topic_name`.
| 2026-12-15T20:41:58.215Z | `content/batches/batch-099.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ssc-cgl`, `ssc-chsl`, `ssc-cpo`, `upsc-cds`) |
| 2026-12-15T20:42:09.217Z | `content/batches/batch-100.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-cpo`) |
| 2026-12-15T20:42:15.214Z | `content/batches/batch-101.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ssc-cgl`, `ssc-chsl`, `ssc-cpo`, `upsc-cds`) |
| 2026-12-15T20:42:24.694Z | `content/batches/batch-102.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`gate-2026`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`) |
| 2026-12-15T20:42:32.339Z | `content/batches/batch-103.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ssc-cgl`, `ssc-chsl`, `ssc-cpo`, `ssc-gd`) |
| 2026-12-15T20:42:39.758Z | `content/batches/batch-104.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ssc-cgl`, `ssc-chsl`, `ssc-cpo`, `ssc-gd`) |
| 2026-12-15T20:42:48.071Z | `content/batches/batch-105.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-cgl`, `ssc-chsl`, `ssc-cpo`) |
| 2026-12-15T20:42:55.442Z | `content/batches/batch-106.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ssc-cgl`, `ssc-chsl`, `ssc-cpo`, `ssc-gd`) |
| 2026-12-15T20:43:02.386Z | `content/batches/batch-107.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ssc-cgl`, `ssc-chsl`, `ssc-cpo`, `upsc-cds`) |
| 2026-12-15T20:43:09.068Z | `content/batches/batch-108.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`gate-2026`, `ssc-cgl`, `ssc-chsl`, `upsssc-lekhpal`) |
- **Milestone 2F — Checkpoint 1 COMPLETE (`Batches #099–#108`, `+500` Qs -> `5,892` Live Unique Questions)**:
  - Covered SSC Tier-1/2 Geometry, Mensuration 2D/3D, Trigonometry, Algebra, Statistics & Probability, Tier-2 Arithmetic, Verbal/Analytical/Spatial Reasoning, English Comprehension/Voice/Cloze/Vocabulary, and Tier-2 Computer Proficiency.
  - Added `+2,000` `#17 question_exam_map` rows (`27,943` total) and ran `build-tests-from-bank.mjs` (`ssc-cgl`, `ssc-chsl`). Verified `TS_FILES_FOUND=0` and `npx eslint src` clean. Live `mock_tests`: `864`.
| 2026-12-15T21:02:05.306Z | `content/batches/batch-109.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`up-police`, `up-police-si`) |
| 2026-12-15T21:02:15.611Z | `content/batches/batch-110.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`up-police`, `up-police-si`) |
| 2026-12-15T21:02:26.001Z | `content/batches/batch-111.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ssc-cgl`, `up-police`, `up-police-si`, `upsssc-pet`) |
| 2026-12-15T21:02:37.717Z | `content/batches/batch-112.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ssc-gd`, `up-police`, `up-police-si`, `upsssc-pet`) |
| 2026-12-15T21:02:45.834Z | `content/batches/batch-113.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`up-police`, `up-police-si`, `uppsc-ro-aro`, `upsssc-pet`) |
| 2026-12-15T21:02:55.710Z | `content/batches/batch-114.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ssc-gd`, `up-police`, `up-police-si`, `upsssc-lekhpal`) |
| 2026-12-15T21:03:04.818Z | `content/batches/batch-115.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-ntpc`, `ssc-gd`, `up-police`, `up-police-si`) |
| 2026-12-15T21:03:13.622Z | `content/batches/batch-116.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`up-police`, `up-police-si`) |
| 2026-12-15T21:03:22.816Z | `content/batches/batch-117.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ssc-gd`, `up-police`, `up-police-si`, `upsssc-pet`) |
| 2026-12-15T21:03:30.902Z | `content/batches/batch-118.json` | `published` | 50 | 50 | 0 | 0 | 50 | 250 links (`up-police`, `up-police-si`, `uppsc-ro-aro`, `upsssc-lekhpal`, `upsssc-pet`) |
- **Milestone 2F — Checkpoint 2 COMPLETE (`Batches #109–#118`, `+500` Qs -> `6,392` Live Unique Questions)**:
  - Covered UP Police SI / Constable Moolvidhi (BNS/BNSS/BSA 2023, IT Act, Traffic, POCSO, RTI, SC/ST, Human Rights), Indian Constitution & Polity, General Hindi Grammar/Poetics/Vocabulary/Literature, UP Police Numerical & Mental Aptitude/Policing Logic, Reasoning, and UP GK/ODOP.
  - Added `+1,750` `#17 question_exam_map` rows (`29,693` total) and ran `build-tests-from-bank.mjs` (`up-police-si`, `up-police`). Verified `TS_FILES_FOUND=0` and `npx eslint src` clean. Live `mock_tests`: `887`.
| 2026-12-15T21:21:46.966Z | `content/batches/batch-119.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`) |
| 2026-12-15T21:21:54.989Z | `content/batches/batch-120.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`) |
| 2026-12-15T21:22:09.285Z | `content/batches/batch-121.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `ssc-gd`) |
| 2026-12-15T21:22:19.758Z | `content/batches/batch-122.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-group-d`, `rrb-ntpc`, `ssc-chsl`, `ssc-gd`) |
| 2026-12-15T21:22:29.763Z | `content/batches/batch-123.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`) |
| 2026-12-15T21:22:38.975Z | `content/batches/batch-124.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `ssc-gd`) |
| 2026-12-15T21:22:47.467Z | `content/batches/batch-125.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-group-d`, `rrb-ntpc`, `ssc-chsl`, `ssc-gd`) |
| 2026-12-15T21:22:57.720Z | `content/batches/batch-126.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`) |
| 2026-12-15T21:23:07.902Z | `content/batches/batch-127.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `ssc-gd`) |
| 2026-12-15T21:23:17.787Z | `content/batches/batch-128.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`rrb-group-d`, `rrb-ntpc`, `ssc-cgl`, `ssc-chsl`) |
- **Milestone 2F — Checkpoint 3 COMPLETE (`Batches #119–#128`, `+500` Qs -> `6,892` Live Unique Questions)**:
  - Covered Railways RRB NTPC & Group D NCERT Physics, Chemistry & Biology (Class 9–10), Railway Arithmetic & DI, Railway Reasoning & Puzzles, Indian Railways & Rail Tech, Static GK (Culture, Awards & Orgs), Geography & Ecology, and History & Economy.
  - Added `+2,000` `#17 question_exam_map` rows (`31,693` total) and ran `build-tests-from-bank.mjs` (`rrb-ntpc`, `rrb-group-d`). Verified `TS_FILES_FOUND=0` and `npx eslint src` clean. Live `mock_tests`: `909`.
| 2026-12-15T21:54:10.437Z | `content/batches/batch-129.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ibps-po-prelims`, `sbi-po-prelims`, `ssc-cgl`, `upsssc-pet`) |
| 2026-12-15T21:54:18.043Z | `content/batches/batch-130.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`ibps-po-prelims`, `sbi-po-prelims`, `ssc-cgl`) |
| 2026-12-15T21:54:28.560Z | `content/batches/batch-131.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ibps-po-prelims`, `rrb-ntpc`, `sbi-po-prelims`, `ssc-cgl`) |
| 2026-12-15T21:54:42.248Z | `content/batches/batch-132.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`ibps-po-prelims`, `sbi-po-prelims`, `upsssc-pet`) |
| 2026-12-15T21:54:50.485Z | `content/batches/batch-133.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ibps-po-prelims`, `rrb-ntpc`, `sbi-po-prelims`, `ssc-cgl`) |
| 2026-12-15T21:55:00.466Z | `content/batches/batch-134.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`ibps-po-prelims`, `sbi-po-prelims`, `ssc-cgl`) |
| 2026-12-15T21:55:09.749Z | `content/batches/batch-135.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ibps-po-prelims`, `sbi-po-prelims`, `uppsc-ro-aro`, `upsc-cse-prelims`) |
| 2026-12-15T21:55:20.978Z | `content/batches/batch-136.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ibps-po-prelims`, `sbi-po-prelims`, `ssc-cgl`, `upsssc-pet`) |
| 2026-12-15T21:55:30.539Z | `content/batches/batch-137.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ibps-po-prelims`, `sbi-po-prelims`, `ssc-cgl`, `ssc-chsl`) |
| 2026-12-15T21:55:40.745Z | `content/batches/batch-138.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`ibps-po-prelims`, `sbi-po-prelims`, `ssc-cgl`, `ssc-chsl`) |
- **Milestone 2F — Checkpoint 4 COMPLETE (`Batches #129–#138`, `+500` Qs -> `7,392` Live Unique Questions)**:
  - Covered IBPS / SBI PO & Banking Prelims/Mains: Number Series, Quadratic Equations & Approximation, Caselet/Tabular/Bar DI, Banking Arithmetic & Probability, Floor/Flat-Floor/Box/Scheduling Puzzles, Syllogism (`Only a few`), Inequalities & Alphanumeric, Machine Input-Output/Coding/Critical Reasoning, RBI/Monetary Policy/NPCI/Basel III, Financial Markets/IRDAI/Economy, and Banking English Error Spotting/Word Swap/Cloze/Para-Jumbles.
  - Added `+1,850` `#17 question_exam_map` rows (`33,543` total) and ran `build-tests-from-bank.mjs` (`ibps-po-prelims`, `sbi-po-prelims`). Verified `TS_FILES_FOUND=0` and `npx eslint src` clean. Live `mock_tests`: `935`.
| 2026-12-16T03:28:24.615Z | `content/batches/batch-139.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`uppsc-pcs`, `uppsc-ro-aro`, `upsc-cse-prelims`, `upsssc-pet`) |
| 2026-12-16T03:28:33.417Z | `content/batches/batch-140.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`uppsc-pcs`, `uppsc-ro-aro`, `upsc-cse-prelims`, `upsssc-pet`) |
| 2026-12-16T03:28:41.195Z | `content/batches/batch-141.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`uppsc-pcs`, `uppsc-ro-aro`, `upsc-cds`, `upsc-cse-prelims`) |
| 2026-12-16T03:28:52.011Z | `content/batches/batch-142.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`uppsc-pcs`, `upsc-cse-prelims`, `upsssc-lekhpal`, `upsssc-pet`) |
| 2026-12-16T03:29:05.670Z | `content/batches/batch-143.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`uppsc-pcs`, `uppsc-ro-aro`, `upsc-cds`, `upsc-cse-prelims`) |
| 2026-12-16T03:29:20.542Z | `content/batches/batch-144.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`uppsc-pcs`, `uppsc-ro-aro`, `upsc-cse-prelims`, `upsssc-pet`) |
| 2026-12-16T03:29:32.365Z | `content/batches/batch-145.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`up-police-si`, `uppsc-ro-aro`, `upsssc-lekhpal`, `upsssc-pet`) |
| 2026-12-16T03:29:43.940Z | `content/batches/batch-146.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`uppsc-pcs`, `uppsc-ro-aro`, `upsssc-lekhpal`, `upsssc-pet`) |
| 2026-12-16T03:29:53.502Z | `content/batches/batch-147.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`uppsc-pcs`, `upsc-cse-prelims`, `upsssc-pet`) |
| 2026-12-16T03:30:03.216Z | `content/batches/batch-148.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`uppsc-pcs`, `uppsc-ro-aro`, `upsc-cse-prelims`, `upsssc-lekhpal`) |
- **Milestone 2F — Checkpoint 5 COMPLETE (`Batches #139–#148`, `+500` Qs -> `7,892` Live Unique Questions)**:
  - Covered UPSC CSE Prelims, UPPSC PCS, UPPSC RO/ARO & UPSSSC Lekhpal/PET: Indian Polity & Constitution, Modern History & Freedom Struggle, Physical/Indian Geography & Ecology, Economy/Budget & Schemes, Ancient/Medieval/Art & Culture, Space/Biotech/Defence/AI, UPPSC RO/ARO Hindi Vocabulary & Usage, UPSSSC Lekhpal UP GK/Rural Dev/IT, UPSC CSAT Comprehension/Quant/Logic, and National Policies & Governance.
  - Added `+1,950` `#17 question_exam_map` rows (`35,493` total) and ran `build-tests-from-bank.mjs` (`upsc-cse-prelims`, `uppsc-pcs`, `uppsc-ro-aro`, `upsssc-lekhpal`). Verified `TS_FILES_FOUND=0` and `npx eslint src` clean. Live `mock_tests`: `985`.

| 2026-12-16T05:10:28.360Z | `content/batches/batch-149.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`ctet`, `up-tgt-pgt`) |
| 2026-12-16T05:10:37.783Z | `content/batches/batch-150.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`ctet`, `up-tgt-pgt`) |
| 2026-12-16T05:10:47.307Z | `content/batches/batch-151.json` | `published` | 50 | 50 | 0 | 0 | 50 | 50 links (`ctet`) |
| 2026-12-16T05:10:58.989Z | `content/batches/batch-152.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`ctet`, `up-tgt-pgt`) |
| 2026-12-16T05:11:10.452Z | `content/batches/batch-153.json` | `published` | 50 | 50 | 0 | 0 | 50 | 50 links (`up-tgt-pgt`) |
| 2026-12-16T05:11:21.041Z | `content/batches/batch-154.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`ctet`, `up-tgt-pgt`) |
| 2026-12-16T05:11:33.385Z | `content/batches/batch-155.json` | `published` | 50 | 50 | 0 | 0 | 50 | 50 links (`upsc-cds`) |
| 2026-12-16T05:11:44.646Z | `content/batches/batch-156.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`ssc-cgl`, `upsc-cds`) |
| 2026-12-16T05:12:06.196Z | `content/batches/batch-157.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`ssc-cgl`, `upsc-cds`) |
| 2026-12-16T05:12:18.321Z | `content/batches/batch-158.json` | `published` | 50 | 50 | 0 | 0 | 50 | 50 links (`upsc-cds`) |

- **Milestone 2F Checkpoint 6 (`batch-149.json` through `batch-158.json`, +500 new questions → 8,392 live total)**:
  - Covered CTET 2026 (CDP & Inclusive Education, Mathematics & Science Pedagogy, Social Studies/EVS & Hindi/English Language Pedagogy), UP TGT/PGT 2026 (General Studies, Teaching Aptitude, Hindi Literature/Grammar, Science & Mathematics), and UPSC CDS 2026 (Elementary Mathematics, English Grammar/Vocabulary, Defence Static GK & Science).
  - `#17 question_exam_map`: `+800` links (`36,293` total mappings); `build-tests-from-bank.mjs` assembled sectionals across `up-tgt-pgt`, `ctet`, `upsc-cds` (`1,008` total `mock_tests`). Verified `TS_FILES_FOUND=0` and `npx eslint src` clean.
| 2026-12-16T05:31:36.942Z | `content/batches/batch-159.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `jee-main`, `neet-ug`) |
| 2026-12-16T05:31:44.971Z | `content/batches/batch-160.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `jee-main`, `neet-ug`) |
| 2026-12-16T05:31:56.229Z | `content/batches/batch-161.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`cuet-ug`, `jee-main`) |
| 2026-12-16T05:32:07.902Z | `content/batches/batch-162.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`cuet-ug`, `jee-main`) |
| 2026-12-16T05:32:20.101Z | `content/batches/batch-163.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`cuet-ug`, `neet-ug`) |
| 2026-12-16T05:32:33.810Z | `content/batches/batch-164.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`cuet-ug`, `neet-ug`) |
| 2026-12-16T05:32:45.670Z | `content/batches/batch-165.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`gate-2026`, `jee-main`) |
| 2026-12-16T05:32:57.776Z | `content/batches/batch-166.json` | `published` | 50 | 50 | 0 | 0 | 50 | 50 links (`gate-2026`) |
| 2026-12-16T05:33:09.853Z | `content/batches/batch-167.json` | `published` | 50 | 50 | 0 | 0 | 50 | 50 links (`cuet-ug`) |
| 2026-12-16T05:33:22.060Z | `content/batches/batch-168.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `jee-main`, `neet-ug`) |

- **Milestone 2F Checkpoint 7 (`batch-159.json` through `batch-168.json`, +500 new questions → 8,892 live total)**:
  - Covered JEE Main & NEET UG Physics/Chemistry/Mathematics/Biology (Botany & Zoology), GATE 2026 General Aptitude, Engineering Math & CS Core, CUET UG Domain (Accountancy, Business Studies, Macroeconomics, Polity, History) & General Test, plus High-Weightage PCM Numericals.
  - `#17 question_exam_map`: `+1,050` links (`37,343` total mappings); `build-tests-from-bank.mjs` assembled sectionals across `jee-main`, `neet-ug`, `gate-2026`, `cuet-ug` (`1,039` total `mock_tests`). Verified `TS_FILES_FOUND=0` and `npx eslint src` clean.
| 2026-12-16T14:02:19.744Z | `content/batches/batch-169.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`cuet-ug`, `gate-2026`) |
| 2026-12-16T14:02:29.336Z | `content/batches/batch-170.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`cuet-ug`, `gate-2026`) |
| 2026-12-16T14:02:38.894Z | `content/batches/batch-171.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`cuet-ug`, `gate-2026`) |
| 2026-12-16T14:02:51.248Z | `content/batches/batch-172.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`cuet-ug`, `gate-2026`) |
| 2026-12-16T14:03:02.394Z | `content/batches/batch-173.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`cuet-ug`, `jee-main`) |
| 2026-12-16T14:03:16.650Z | `content/batches/batch-174.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `jee-main`, `neet-ug`) |
| 2026-12-16T14:03:30.780Z | `content/batches/batch-175.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`cuet-ug`, `jee-main`) |
| 2026-12-16T14:03:43.270Z | `content/batches/batch-176.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`cuet-ug`, `neet-ug`) |
| 2026-12-16T14:03:56.039Z | `content/batches/batch-177.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`cuet-ug`, `neet-ug`) |
| 2026-12-16T14:04:08.460Z | `content/batches/batch-178.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`cuet-ug`, `gate-2026`) |

- **Milestone 2F Checkpoint 8 (`batch-169.json` through `batch-178.json`, +500 new questions → 9,392 live total)**:
  - Covered University NEP-2020 Core across `B.C.A.` (C/OOP, Digital Electronics, OS/DBMS, Data Structures, Computer Networks, Java/Web Tech, Software Engg, AI/Cloud/Data Mining) and `B.Sc.` (Calculus, Linear Algebra, Mechanics, Optics, Electromagnetism, Quantum, Organic/Physical/Inorganic Chemistry, Botany, Zoology), cross-mapped to `gate-2026`, `jee-main`, `neet-ug`, and `cuet-ug`.
  - `#17 question_exam_map`: `+1,050` links (`38,393` total mappings); ran `align-2026-mocks-and-university.mjs` + `build-tests-from-bank.mjs` (`1,058` total `mock_tests`; `bca` expanded from `21` to `26` mocks across `24` subjects). Verified `TS_FILES_FOUND=0`.
| 2026-12-16T14:17:15.124Z | `content/batches/batch-179.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `ibps-po-prelims`, `sbi-po-prelims`) |
| 2026-12-16T14:17:27.358Z | `content/batches/batch-180.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `ibps-po-prelims`, `sbi-po-prelims`) |
| 2026-12-16T14:17:41.868Z | `content/batches/batch-181.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`cuet-ug`, `ibps-po-prelims`) |
| 2026-12-16T14:17:56.494Z | `content/batches/batch-182.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`cuet-ug`, `sbi-po-prelims`) |
| 2026-12-16T14:18:11.993Z | `content/batches/batch-183.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `uppsc-pcs`, `upsc-cse-prelims`) |
| 2026-12-16T14:18:25.268Z | `content/batches/batch-184.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`cuet-ug`, `up-tgt-pgt`, `uppsc-ro-aro`) |
| 2026-12-16T14:18:38.864Z | `content/batches/batch-185.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`ctet`, `up-tgt-pgt`) |
| 2026-12-16T14:18:49.126Z | `content/batches/batch-186.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`ctet`, `up-tgt-pgt`, `upsssc-lekhpal`) |
| 2026-12-16T14:19:01.089Z | `content/batches/batch-187.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`rrb-group-d`, `rrb-ntpc`, `upsc-cds`) |
| 2026-12-16T14:19:18.588Z | `content/batches/batch-188.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`ssc-cgl`, `ssc-cpo`, `upsc-cds`) |
| 2026-12-16T14:19:33.164Z | `content/batches/batch-189.json` | `published` | 50 | 50 | 0 | 0 | 50 | 100 links (`jee-main`, `neet-ug`) |
| 2026-12-16T14:19:48.726Z | `content/batches/batch-190.json` | `published` | 50 | 50 | 0 | 0 | 50 | 150 links (`uppsc-pcs`, `uppsc-ro-aro`, `upsc-cse-prelims`) |
| 2026-12-16T14:20:04.518Z | `content/batches/batch-191.json` | `published` | 50 | 50 | 0 | 0 | 50 | 200 links (`up-police`, `up-police-si`, `upsssc-lekhpal`, `upsssc-pet`) |

- **Milestone 2F Checkpoint 9 (`batch-179.json` through `batch-191.json`, +650 new questions → 10,042 live total — MILESTONE 2F TARGET ACHIEVED)**:
  - Covered University NEP-2020 `B.Com.` (`batch-179..180`), `B.B.A.` (`batch-181..182`), `B.A.` (`batch-183..184`), Teaching/Pedagogy & SST (`batch-185..186`), RRB Group D/NTPC Science & Defence/CDS/CPO (`batch-187..188`), JEE/NEET Physics-Chem & UPSC/UPPSC GS/UP-Special (`batch-189..190`), and UPSSSC Lekhpal/PET + UP Police SI BNS/Hindi (`batch-191`).
  - `#17 question_exam_map`: `+1,800` links (**`40,193`** total mappings across `10,042 / 10,042` published unique questions with `0` duplicates).
  - Ran `align-2026-mocks-and-university.mjs` + `build-tests-from-bank.mjs` across `up-tgt-pgt`, `ctet`, `rrb-group-d`, `upsc-cds`, `ssc-cpo`, `upsssc-lekhpal`, `upsc-cse-prelims`, `uppsc-ro-aro` (**`1,090`** total `mock_tests`; University mocks: `bsc` 38, `bca` 28, `ba` 44, `bcom` 26, `bba` 25).
  - Final verification: `TS_FILES_FOUND=0`, ESLint on `src` exited `0`, and `npm run build` (Next.js 16.5.1 Turbopack) exited `0` (`BUILD_EXIT=0`).
