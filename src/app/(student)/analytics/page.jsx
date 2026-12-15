import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, BarChart3, Play } from 'lucide-react';
import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import {
  aggregateWeakSections,
  extractLatestMistakes,
} from '@/lib/analytics';
import { computeCombinedUserStreak } from '@/lib/memoryRescue';
import StudentAnalyticsClient from '@/components/StudentAnalyticsClient';

export const dynamic = 'force-dynamic';

export default async function AnalyticsPage() {
  const [supabase, user] = await Promise.all([
    createClient(),
    getCachedUser(),
  ]);

  if (!user) {
    redirect('/login?next=/analytics');
  }

  const { data: attempts } = await supabase
    .from('test_attempts')
    .select(
      'id, test_id, score, accuracy, correct_count, wrong_count, unattempted_count, submitted_at, mock_tests(title, exams(name))'
    )
    .eq('user_id', user.id)
    .eq('status', 'submitted')
    .order('submitted_at', { ascending: false })
    .limit(100);

  const submitted = attempts ?? [];
  const attemptIds = submitted.map((a) => a.id);

  let weakSections = [];
  let mistakeCount = 0;

  if (attemptIds.length > 0) {
    const { data: answerRows } = await supabase
      .from('attempt_answers')
      .select(
        'attempt_id, question_id, selected_option, questions(id, section_name, correct_option)'
      )
      .in('attempt_id', attemptIds);

    weakSections = aggregateWeakSections(answerRows);
    mistakeCount = extractLatestMistakes(submitted, answerRows).length;
  }

  const streakDb = hasServiceRoleKey() ? createAdminClient() : supabase;
  const streakDays = await computeCombinedUserStreak(
    streakDb,
    user.id,
    submitted.map((a) => a.submitted_at)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#FF6B00]">
            <BarChart3 className="h-3.5 w-3.5" />
            Performance Intelligence
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            Your Analytics &amp; Weak Sections
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track accuracy across your last 10 submitted mock tests and identify
            sections to revise next.
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            href="/mocks"
            style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Practice Mock</span>
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0E1324] hover:bg-slate-100"
          >
            <span>Dashboard</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <StudentAnalyticsClient
        trendAttempts={submitted.slice(0, 10)}
        weakSections={weakSections}
        streakDays={streakDays}
        mistakeCount={mistakeCount}
      />
    </div>
  );
}
