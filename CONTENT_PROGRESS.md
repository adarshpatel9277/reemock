# ReeMock Content Production Progress

## Rollout Checklist (Steps 0 – 12)
- [x] **Step 0** — DONE: `scripts/validate-and-import.mjs`, `scripts/build-tests-from-bank.mjs`, `#25 Admin Syllabus Coverage Tracker` (`/admin/coverage`), target exam bootstrap (`ssc-cgl`, `ssc-chsl`, `rrb-ntpc`, `up-police`, `upsssc-pet`), and PostgREST pagination + `/mocks` bank count fixes.
- [x] **Step 1** — DONE: `content/batches/batch-001.json` (Quant Part 1 — 50/50 valid, 50 synced in DB, 200 exam mappings)
- [x] **Step 2** — DONE: `content/batches/batch-002.json` (Quant Part 2 — 50/50 inserted, 0 dupes, 200 exam mappings)
- [ ] **Step 3** — `content/batches/batch-003.json` (Reasoning Part 1 — 50 Qs)
- [ ] **Step 4** — `content/batches/batch-004.json` (Reasoning Part 2 — 50 Qs)
- [ ] **Step 5** — `content/batches/batch-005.json` (General Knowledge Part 1 — 50 Qs)
- [ ] **Step 6** — `content/batches/batch-006.json` (Indian Geography & UP Special GK — 50 Qs)
- [ ] **Step 7** — `content/batches/batch-007.json` (General Science — 50 Qs)
- [ ] **Step 8** — `content/batches/batch-008.json` (English Language — 50 Qs)
- [ ] **Step 9** — `content/batches/batch-009.json` (General Hindi — 50 Qs)
- [ ] **Step 10** — `content/batches/batch-010.json` (Computer Awareness & Static GK — 50 Qs)
- [ ] **Step 11** — `node scripts/build-tests-from-bank.mjs` (3 Full Mocks + 15 Sectional + 30 Topic-Wise Tests)
- [ ] **Step 12** — Final QA (`npm run lint`, `npm run build`, route checks, final inventory)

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
