# ReeMock

Bilingual (English + Hindi) Indian competitive exam and university (NEP-2020) mock test platform built with **Next.js 16 (App Router, Turbopack)**, **React 19**, **Tailwind CSS 4**, and **Supabase**. Pure JavaScript codebase (no TypeScript).

## Tech Stack

- **Framework:** Next.js `16.5.1` (App Router), React `19.3.1`
- **Styling:** Tailwind CSS `4.3.3`, `lucide-react`
- **Backend / Auth / DB:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`)
- **Utilities:** `xlsx` (bulk Excel/CSV import), `qrcode` (UPI checkout QR), `razorpay` (legacy payment verification)

## Key Features

### Student Portal
- **Competitive Exams & University (NEP-2020):** Browse categories, exams, subjects, sectional/topic-wise mocks, PYQ papers, daily quizzes, and live tests.
- **CBT Test Engine & Review:** Fullscreen timed exam interface with section/question palette, Hindi/English toggle, and `sessionStorage` question caching.
- **Analytics & Revision:** Dashboard recommendations, accuracy/weak-chapter breakdown, mistake notebook, bookmarks, Memory Rescue, streaks, leaderboard, typing test, speed maths, and battle rooms.
- **Passes & Payments:** UPI payment approval workflow (₹9 / ₹29 passes) with server-side access enforcement and legacy Razorpay receipts.
- **Preset Avatars & Banners:** 6 lightweight static SVG avatars (`public/avatars/avatar-1.svg`–`avatar-6.svg`) and 6 banners (`public/banners/banner-1.svg`–`banner-6.svg`) served directly from Vercel CDN with zero Supabase Storage egress for user photos.
- **Custom 404 Page:** Static `src/app/not-found.jsx` with ReeMock navigation and quick-link cards.

### Admin Panel (`/admin`)
- **Overview & Notification Center:** KPI summary, date-range charts, and a top-bar alert popover (`/api/admin/notifications`) reporting pending UPI approvals, published mocks with 0 questions, missing exam mappings, open question reports, and pending review questions (fetched once on mount with manual Refresh — no background polling).
- **Bulk Import Wizard & 50-Slot Mock Manager (`/admin/questions/import`):** Cascading `Category → Exam → Subject` selector, inline list-wise management of Slots `#001`–`#050` (add/edit/delete mock metadata and questions), and bottom `.xlsx` / `.csv` / `.json` file upload or JSON paste.
- **Exam Hierarchy Manager (`/admin/exams`):** Strict parent-child `Category → Exam → Subject` flow with auto-slug generation, duplicate checks, and delete guards against orphan records.
- **Users & Roles (`/admin/users`):** Compact Excel-style spreadsheet table with 5-role RBAC, pass grant/revoke, suspend/restore, and strict **25-row server-side pagination** via Supabase `.range(from, to)`.
- **Standardized 25-Row Pagination:** Applied across Question Bank, Users & Roles, UPI & Legacy Payments, Mock Tests list, Analytics tables, Audit Logs, and Question Reports.
- **Additional Tools:** PYQ Papers (`/admin/pyqs`), University Courses (`/admin/university`), Syllabus Coverage (`/admin/coverage`), Question Reports (`/admin/reports`), Batches & Coupons, Site Customizer, Testimonials, and JSON/CSV Data Backup (`/admin/backup`).

## Caching & Egress Optimization

- **Server-side cache (`src/lib/cachedData.js`):** Public catalog queries (`site_settings`, `pass_plans`, `exam_categories`, `exams`, `exam_subjects`, `university_*`, `testimonials`, `live_tests`, `get_global_leaderboard`, filtered `mock_tests`) use a cookieless public Supabase client wrapped in `unstable_cache` + React `cache()`.
- **Cookieless public routes:** `(student)/layout.jsx` and public pages hydrate auth client-side from `AuthContext` (singleton browser client with in-flight guards), keeping public catalog/SEO pages cacheable while `src/middleware.js` enforces `supabase.auth.getUser()` on protected routes.
- **On-demand cache purge:** Send a `POST` request to `/api/revalidate` after direct DB uploads or edits:

```bash
curl -X POST https://www.reemock.site/api/revalidate \
  -H "Content-Type: application/json" \
  -d '{"secret":"YOUR_REVALIDATE_SECRET","tags":["catalog","mock-tests"]}'
```

Supported tags: `site-settings`, `pass-plans`, `catalog`, `mock-tests`, `live-tests`, `leaderboard`, `testimonials`. Omit `tags` to revalidate all tags.

## Environment Variables

Configure these in `.env.local` (local) and Vercel Project Settings (production):

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# On-demand cache revalidation
REVALIDATE_SECRET=

# UPI Checkout
NEXT_PUBLIC_UPI_ID=
NEXT_PUBLIC_UPI_PAYEE_NAME=

# Legacy Razorpay (optional if using UPI only)
NEXT_PUBLIC_RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

- `npm run dev` — Start the Next.js development server.
- `npm run build` — Run a production build (Turbopack).
- `npm run start` — Serve the production build locally.
- `npm run lint` — Run ESLint.

## Project Structure

```text
public/
  avatars/          # Static SVG avatar presets (avatar-1..6.svg)
  banners/          # Static SVG banner presets (banner-1..6.svg)
src/
  app/
    (auth)/         # Login, signup, password reset, OAuth callback
    (student)/      # Dashboard, mocks, PYQs, live, profile, revision tools
    admin/          # Admin studio routes (overview, import, exams, users, etc.)
    api/            # Route handlers (admin APIs, payments, profile, revalidate)
    exams/          # Public SEO exam explorer routes
    university/     # Public NEP-2020 university course routes
    not-found.jsx   # Custom 404 page
    sitemap.js      # Cached XML sitemap
    robots.js       # Bot crawl rules
  components/       # Reusable UI, CBT engine, and Admin client components
  context/          # AuthContext singleton provider
  lib/              # Supabase clients, cachedData, access control, helpers
  middleware.js     # Auth guard for protected routes
```
