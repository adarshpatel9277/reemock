-- ReeMock 24-Point Pro Upgrade (Idempotent Migration)
-- Run in Supabase SQL Editor. Safe to re-run multiple times.

-- 1. Profiles: 5-role hierarchy + account suspension fields (#8, #13)
alter table public.profiles add column if not exists is_suspended boolean not null default false;
alter table public.profiles add column if not exists suspended_at timestamptz;
alter table public.profiles add column if not exists suspended_reason text;

do $$
begin
  if exists (
    select 1 from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and conname = 'profiles_role_check'
  ) then
    alter table public.profiles drop constraint profiles_role_check;
  end if;
exception when others then null;
end $$;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('owner', 'admin', 'editor', 'reviewer', 'teacher', 'student'));

-- 2. Exams: Hierarchy, Official Source URL, Pattern & Syllabus (#2, #9)
alter table public.exams add column if not exists official_source_url text;
alter table public.exams add column if not exists stages_json jsonb not null default '[]'::jsonb;
alter table public.exams add column if not exists syllabus_json jsonb not null default '[]'::jsonb;
alter table public.exams add column if not exists pattern_json jsonb not null default '{}'::jsonb;

-- 3. Mock Tests: Sectional Timing/Locking, Shuffle, Subject/Topic, Status (#9, #12, #20)
alter table public.mock_tests add column if not exists sectional_timing_enabled boolean not null default false;
alter table public.mock_tests add column if not exists sectional_locking_enabled boolean not null default false;
alter table public.mock_tests add column if not exists section_durations jsonb not null default '{}'::jsonb;
alter table public.mock_tests add column if not exists shuffle_questions boolean not null default false;
alter table public.mock_tests add column if not exists shuffle_options boolean not null default false;
alter table public.mock_tests add column if not exists subject_name text;
alter table public.mock_tests add column if not exists topic_name text;
alter table public.mock_tests add column if not exists total_marks numeric;
alter table public.mock_tests add column if not exists status text not null default 'published';

-- 4. Questions: Bank metadata, workflow status, passages, #18 pro solution & #19 PYQ fields (#1, #10, #18, #19)
do $$
begin
  alter table public.questions alter column test_id drop not null;
exception when others then null;
end $$;

alter table public.questions add column if not exists subject text;
alter table public.questions add column if not exists topic text;
alter table public.questions add column if not exists subtopic text;
alter table public.questions add column if not exists difficulty text not null default 'moderate';
alter table public.questions add column if not exists status text not null default 'published';
alter table public.questions add column if not exists reviewer_comment text;
alter table public.questions add column if not exists tags jsonb not null default '[]'::jsonb;
alter table public.questions add column if not exists passage_en text;
alter table public.questions add column if not exists passage_hi text;
alter table public.questions add column if not exists shortcut_en text;
alter table public.questions add column if not exists shortcut_hi text;
alter table public.questions add column if not exists formula text;
alter table public.questions add column if not exists common_mistake_en text;
alter table public.questions add column if not exists common_mistake_hi text;
alter table public.questions add column if not exists estimated_seconds int;
alter table public.questions add column if not exists is_pyq boolean not null default false;
alter table public.questions add column if not exists pyq_year int;
alter table public.questions add column if not exists pyq_stage text;
alter table public.questions add column if not exists pyq_shift text;
alter table public.questions add column if not exists pyq_authenticity text not null default 'verified_official';
alter table public.questions add column if not exists created_by uuid references public.profiles(id) on delete set null;
alter table public.questions add column if not exists created_at timestamptz not null default now();

-- Backfill subject/topic from existing section_name / chapter_name if empty
update public.questions
set subject = coalesce(subject, section_name),
    topic = coalesce(topic, chapter_name)
where subject is null or topic is null;

-- 5. #17 CORE ARCHITECTURE: Multi-Exam Question Sharing Map
create table if not exists public.question_exam_map (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  exam_id uuid not null references public.exams(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(question_id, exam_id)
);

create index if not exists idx_qem_exam on public.question_exam_map(exam_id);
create index if not exists idx_qem_question on public.question_exam_map(question_id);

-- Backfill question_exam_map from legacy questions.test_id -> mock_tests.exam_id
insert into public.question_exam_map (question_id, exam_id)
select distinct q.id, mt.exam_id
from public.questions q
join public.mock_tests mt on mt.id = q.test_id
where mt.exam_id is not null
on conflict (question_id, exam_id) do nothing;

alter table public.question_exam_map enable row level security;
drop policy if exists "question_exam_map_public_read" on public.question_exam_map;
create policy "question_exam_map_public_read" on public.question_exam_map
  for select using (true);

-- 6. Mock Test <-> Bank Question Junction (reuses shared questions without duplicating rows) (#12, #17)
create table if not exists public.mock_test_questions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.mock_tests(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  question_order int not null default 1,
  created_at timestamptz not null default now(),
  unique(test_id, question_id)
);

create index if not exists idx_mtq_test on public.mock_test_questions(test_id);
create index if not exists idx_mtq_question on public.mock_test_questions(question_id);

alter table public.mock_test_questions enable row level security;
drop policy if exists "mock_test_questions_public_read" on public.mock_test_questions;
create policy "mock_test_questions_public_read" on public.mock_test_questions
  for select using (true);

-- 7. #15 Admin Audit Logs
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role text,
  action text not null,
  entity_type text not null,
  entity_id text,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.admin_audit_logs(created_at desc);

alter table public.admin_audit_logs enable row level security;

-- 8. #4 Shareable Custom Practice Tests
create table if not exists public.shared_custom_tests (
  id uuid primary key default gen_random_uuid(),
  share_code text unique not null,
  created_by uuid references public.profiles(id) on delete set null,
  title text not null,
  config_json jsonb not null default '{}'::jsonb,
  question_ids jsonb not null default '[]'::jsonb,
  attempts_count int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_shared_custom_code on public.shared_custom_tests(share_code);

alter table public.shared_custom_tests enable row level security;
drop policy if exists "shared_custom_tests_public_read" on public.shared_custom_tests;
create policy "shared_custom_tests_public_read" on public.shared_custom_tests
  for select using (true);

-- 9. #19 PYQ Materials stage & authenticity + #22 Current Affairs event_date, source_url, period_type
alter table public.pyq_materials add column if not exists stage text;
alter table public.pyq_materials add column if not exists authenticity text not null default 'verified_official';

alter table public.current_affairs add column if not exists event_date date;
alter table public.current_affairs add column if not exists source_url text;
alter table public.current_affairs add column if not exists period_type text not null default 'daily';

-- 10. Expand mock_tests.test_type check constraint for topic, live & daily_quiz tests
do $$
begin
  if exists (
    select 1 from pg_constraint
    where conrelid = 'public.mock_tests'::regclass
      and conname = 'mock_tests_test_type_check'
  ) then
    alter table public.mock_tests drop constraint mock_tests_test_type_check;
  end if;
exception when others then null;
end $$;

alter table public.mock_tests
  add constraint mock_tests_test_type_check
  check (test_type in ('full_mock', 'sectional', 'pyq_mock', 'topic', 'live', 'daily_quiz'));
