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
