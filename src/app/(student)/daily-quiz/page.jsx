import Link from 'next/link';
import {
  Award,
  CheckCircle2,
  Clock,
  HelpCircle,
  Play,
  Sparkles,
} from 'lucide-react';
import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export default async function DailyQuizPage() {
  const [supabase, user] = await Promise.all([
    createClient(),
    getCachedUser(),
  ]);
  const fallback = hasServiceRoleKey() ? createAdminClient() : null;

  let { data: quizzes, error } = await supabase
    .from('mock_tests')
    .select(
      'id, title, duration_minutes, positive_marks, negative_marks, created_at, exams(name, slug)'
    )
    .eq('is_published', true)
    .eq('is_daily_quiz', true)
    .order('created_at', { ascending: false });

  if (error && fallback) {
    const retry = await fallback
      .from('mock_tests')
      .select(
        'id, title, duration_minutes, positive_marks, negative_marks, created_at, exams(name, slug)'
      )
      .eq('is_published', true)
      .eq('is_daily_quiz', true)
      .order('created_at', { ascending: false });
    quizzes = retry.data ?? [];
  }

  const rawQuizzes = quizzes ?? [];
  const countClient = fallback ?? supabase;

  const [counts, userAttemptsRes] = await Promise.all([
    Promise.all(
      rawQuizzes.map((q) =>
        countClient
          .from('questions')
          .select('id', { count: 'exact', head: true })
          .eq('test_id', q.id)
      )
    ),
    user && rawQuizzes.length > 0
      ? supabase
          .from('test_attempts')
          .select('id, test_id, score, accuracy, submitted_at')
          .eq('user_id', user.id)
          .eq('status', 'submitted')
          .in(
            'test_id',
            rawQuizzes.map((q) => q.id)
          )
          .order('submitted_at', { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  const attemptByTestId = new Map();
  (userAttemptsRes.data ?? []).forEach((att) => {
    if (!attemptByTestId.has(att.test_id)) {
      attemptByTestId.set(att.test_id, att);
    }
  });

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-950/30 via-slate-900 to-slate-900 p-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
          <Sparkles className="h-3.5 w-3.5" />
          Daily Free Mini Quiz
        </span>
        <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
          Daily Practice Quizzes
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Keep your Practice Streak alive with short, high-yield bilingual
          quizzes every day.
        </p>
      </div>

      {rawQuizzes.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rawQuizzes.map((quiz, idx) => {
            const qCount = counts[idx]?.count ?? 0;
            const completedAttempt = attemptByTestId.get(quiz.id);

            return (
              <div
                key={quiz.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                      FREE QUIZ
                    </span>
                    {completedAttempt && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/20 px-2.5 py-0.5 text-xs font-semibold text-indigo-300">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                      </span>
                    )}
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-white">
                    {quiz.title}
                  </h2>
                  {quiz.exams?.name && (
                    <p className="mt-1 text-xs font-medium text-indigo-300">
                      {quiz.exams.name}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <HelpCircle className="h-3.5 w-3.5 text-indigo-400" />
                      {qCount} Qs
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-cyan-400" />
                      {quiz.duration_minutes} min
                    </span>
                  </div>

                  {completedAttempt && (
                    <p className="mt-3 text-xs text-emerald-300">
                      Last Score: {Number(completedAttempt.score).toFixed(2)} (
                      {Number(completedAttempt.accuracy).toFixed(1)}%)
                    </p>
                  )}
                </div>

                {completedAttempt ? (
                  <div className="mt-5 flex gap-2">
                    <Link
                      href={`/test/${quiz.id}/result/${completedAttempt.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:border-indigo-500"
                    >
                      <Award className="h-3.5 w-3.5" />
                      <span>Solutions</span>
                    </Link>
                    <Link
                      href={`/test/${quiz.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Re-Attempt</span>
                    </Link>
                  </div>
                ) : (
                  <Link
                    href={`/test/${quiz.id}`}
                    className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
                  >
                    <Play className="h-4 w-4" />
                    <span>Attempt Today&apos;s Quiz</span>
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-10 text-center text-sm text-slate-400">
          No Daily Free Quizzes published yet. Check back soon or explore Mock
          Tests!
        </div>
      )}
    </div>
  );
}
