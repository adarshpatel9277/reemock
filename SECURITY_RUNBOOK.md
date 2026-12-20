# ReeMock Security & Recovery Runbook

Practical operations guide for `https://www.reemock.site` (`null_mock`, Supabase project `null-mock`). Never paste secret values into this file or git history.

## 1. Instant Rollback (Vercel)
1. Open the Vercel project dashboard -> **Deployments**.
2. Locate the last known-good **Production** deployment before the incident.
3. Click **...** -> **Instant Rollback** (restores traffic immediately without rebuilding).
4. Verify:
   - `/` loads cleanly with security headers (`Strict-Transport-Security`, `X-Frame-Options: DENY`, `Content-Security-Policy`).
   - `/api/access/me` returns `Cache-Control: no-store, private`.
   - `/batches`, `/speed-maths`, and `/typing-test` load normally.
5. After stabilizing, revert or patch the offending commit on `main` and redeploy through normal CI.

## 2. Backup & Restore Verification
- **Application content backups:** Sign in as Owner/Admin -> `/admin/backup` -> export `exams`, `questions`, and `mock_tests` (JSON/CSV, capped at 10,000 questions per export, rate-limited to `5 req/min`).
- **Database backups (Supabase):** Confirm automated daily backups (or Point-in-Time Recovery) are active in **Supabase Dashboard -> Database -> Backups**.
- **Quarterly restore drill:** Restore the latest snapshot to a staging project (never overwrite production directly), then check row counts across `questions`, `mock_tests`, `question_exam_map`, `test_attempts`, `pass_plans`, and `user_passes`.

## 3. Credential Rotation Checklist
Rotate immediately if any env variable is leaked, exposed in logs, or suspected compromised:
1. **`SUPABASE_SERVICE_ROLE_KEY`**: Rotate/regenerate in Supabase Dashboard -> **Project Settings -> API**, update Vercel Production & Preview env vars, redeploy, and update local `.env.local` (never commit).
2. **`NEXT_PUBLIC_SUPABASE_ANON_KEY`**: Only rotate if JWT secret is rotated (note: rotating the JWT secret signs out all active users).
3. **`RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET`** (legacy): Rotate in Razorpay Dashboard if legacy webhooks remain enabled.
4. **Admin/Staff accounts**: Review `/admin/users` and revoke/downgrade any unexpected `owner`, `admin`, `editor`, or `reviewer` accounts immediately.
5. **Re-check Vercel Deployment logs** and **Supabase Auth logs** after rotation.

## 4. Incident Containment & Response
1. **Detect & triage:** Check `/admin/audit-logs`, Vercel Runtime Logs, and Supabase Auth/Database Logs to identify scope (affected user IDs, routes, timestamps).
2. **Contain:**
   - Enable **Maintenance Mode** in `/admin/settings` if active tampering or data exposure is ongoing.
   - Suspend compromised accounts via `/admin/users` (`is_suspended = true`).
   - Disable suspect API keys or roll back Vercel immediately (Section 1).
3. **Preserve evidence:** Export relevant `admin_audit_logs` rows and request logs before modifying records. Never delete real student attempts or payment history.
4. **Remediate & verify:** Patch the root cause, run `node scripts/verify-scoring.mjs` and `npm run build`, redeploy, and confirm the issue is closed.
5. **Communicate & follow up:** Notify affected students if personal data or exam fairness was impacted; record root cause and prevention steps in the post-incident note.
