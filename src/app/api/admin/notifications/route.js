import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/adminAuth';
import { isAdminOrOwner } from '@/lib/rbac';
import { PRIVATE_NO_STORE_HEADERS } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const isAdmin = isAdminOrOwner(auth.normalizedRole);

    const [upiRes, reportsRes, pendingQRes, mocksRes] = await Promise.allSettled([
      isAdmin
        ? auth.db
            .from('upi_payment_requests')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'pending')
        : Promise.resolve({ count: 0 }),
      auth.db
        .from('question_reports')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'open'),
      auth.db
        .from('questions')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending_review'),
      auth.db
        .from('mock_tests')
        .select('id, exam_id, university_subject_id, questions(count), mock_test_questions(count)')
        .eq('is_published', true)
        .limit(250),
    ]);

    const pendingUpiCount =
      upiRes.status === 'fulfilled' && !upiRes.value?.error
        ? Number(upiRes.value?.count ?? 0)
        : 0;
    const openReportsCount =
      reportsRes.status === 'fulfilled' && !reportsRes.value?.error
        ? Number(reportsRes.value?.count ?? 0)
        : 0;
    const pendingQuestionsCount =
      pendingQRes.status === 'fulfilled' && !pendingQRes.value?.error
        ? Number(pendingQRes.value?.count ?? 0)
        : 0;

    let emptyPublishedMocksCount = 0;
    let unmappedPublishedMocksCount = 0;
    if (mocksRes.status === 'fulfilled' && !mocksRes.value?.error) {
      const mockRows = Array.isArray(mocksRes.value?.data)
        ? mocksRes.value.data
        : [];
      for (const m of mockRows) {
        const directCount = Array.isArray(m.questions)
          ? Number(m.questions[0]?.count ?? 0)
          : 0;
        const junctionCount = Array.isArray(m.mock_test_questions)
          ? Number(m.mock_test_questions[0]?.count ?? 0)
          : 0;
        if (Math.max(directCount, junctionCount) === 0) {
          emptyPublishedMocksCount += 1;
        }
        if (!m.exam_id && !m.university_subject_id) {
          unmappedPublishedMocksCount += 1;
        }
      }
    }

    const items = [
      ...(isAdmin
        ? [
            {
              key: 'pending_payments',
              label: 'Pending UPI Approvals',
              count: pendingUpiCount,
              href: '/admin/payments',
              tone: 'amber',
            },
          ]
        : []),
      {
        key: 'empty_mocks',
        label: 'Published Mocks with 0 Questions',
        count: emptyPublishedMocksCount,
        href: '/admin/mocks',
        tone: 'rose',
      },
      {
        key: 'unmapped_mocks',
        label: 'Mocks Missing Exam Mapping',
        count: unmappedPublishedMocksCount,
        href: '/admin/mocks',
        tone: 'rose',
      },
      {
        key: 'open_reports',
        label: 'Open Question Reports',
        count: openReportsCount,
        href: '/admin/reports',
        tone: 'rose',
      },
      {
        key: 'pending_questions',
        label: 'Pending Review Questions',
        count: pendingQuestionsCount,
        href: '/admin/questions?status=pending_review',
        tone: 'amber',
      },
    ];

    const total = items.reduce((sum, item) => sum + Number(item.count || 0), 0);

    return NextResponse.json(
      {
        total,
        pendingUpiCount,
        openReportsCount,
        pendingQuestionsCount,
        emptyPublishedMocksCount,
        unmappedPublishedMocksCount,
        items,
        fetchedAt: new Date().toISOString(),
      },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: 'Failed to load admin notifications.' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }
}
