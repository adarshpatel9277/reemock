import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import { runWithColumnFallback } from '@/lib/dbSafe';
import { logAdminAction } from '@/lib/auditLog';

function revalidateReportRoutes() {
  revalidatePath('/admin');
  revalidatePath('/admin/reports');
  revalidatePath('/admin/questions');
  revalidatePath('/practice');
}

export async function GET(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const reportId = searchParams.get('reportId');
    if (!reportId) {
      return NextResponse.json(
        { error: 'reportId is required' },
        { status: 400 }
      );
    }

    const { data: report, error: reportErr } = await auth.db
      .from('question_reports')
      .select('*')
      .eq('id', reportId)
      .maybeSingle();

    if (reportErr || !report) {
      return NextResponse.json(
        { error: reportErr?.message || 'Report not found.' },
        { status: 404 }
      );
    }

    const [questionRes, testRes, profileRes, authUserRes] = await Promise.all([
      report.question_id
        ? auth.db
            .from('questions')
            .select('*')
            .eq('id', report.question_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      report.test_id
        ? auth.db
            .from('mock_tests')
            .select('id, title')
            .eq('id', report.test_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      report.user_id
        ? auth.db
            .from('profiles')
            .select('id, full_name')
            .eq('id', report.user_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      report.user_id && auth.db.auth?.admin?.getUserById
        ? auth.db.auth.admin.getUserById(report.user_id).catch(() => null)
        : Promise.resolve(null),
    ]);

    const rawReason = String(report.reason || '');
    const colonIdx = rawReason.indexOf(':');
    const reasonCategory =
      colonIdx > 0 ? rawReason.slice(0, colonIdx).trim() : rawReason || 'Issue';
    const studentComment =
      colonIdx > 0 ? rawReason.slice(colonIdx + 1).trim() : '';

    return NextResponse.json({
      report: {
        id: report.id,
        status: report.status || 'open',
        reason: rawReason,
        reasonCategory,
        studentComment,
        createdAt: report.created_at || null,
        resolvedAt: report.resolved_at || null,
        userId: report.user_id || null,
        questionId: report.question_id || null,
        testId: report.test_id || null,
        testTitle: testRes?.data?.title || 'Deleted / Unknown Test',
        studentName: profileRes?.data?.full_name || 'Student',
        studentEmail: authUserRes?.data?.user?.email || '',
      },
      question: questionRes?.data || null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to load report details.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    const { reportId, status, questionUpdate } = body ?? {};

    if (!reportId) {
      return NextResponse.json(
        { error: 'reportId is required' },
        { status: 400 }
      );
    }

    const { data: existingReport, error: fetchErr } = await auth.db
      .from('question_reports')
      .select('id, question_id, status')
      .eq('id', reportId)
      .maybeSingle();

    if (fetchErr || !existingReport) {
      return NextResponse.json(
        { error: fetchErr?.message || 'Report not found' },
        { status: 404 }
      );
    }

    let updatedQuestion = null;
    if (questionUpdate && typeof questionUpdate === 'object') {
      const targetQuestionId =
        questionUpdate.id || existingReport.question_id || null;
      if (!targetQuestionId) {
        return NextResponse.json(
          { error: 'No linked question ID found to update.' },
          { status: 400 }
        );
      }

      const qEn = String(questionUpdate.question_en || '').trim();
      const optsEn = Array.isArray(questionUpdate.options_en)
        ? questionUpdate.options_en.slice(0, 4).map((o) => String(o ?? '').trim())
        : [];
      const optsHi = Array.isArray(questionUpdate.options_hi)
        ? questionUpdate.options_hi.slice(0, 4).map((o) => String(o ?? '').trim())
        : ['', '', '', ''];

      if (!qEn) {
        return NextResponse.json(
          { error: 'Question text (English) is required.' },
          { status: 400 }
        );
      }
      if (optsEn.length !== 4 || optsEn.some((opt) => !opt)) {
        return NextResponse.json(
          { error: 'All 4 English options (A-D) are required.' },
          { status: 400 }
        );
      }

      const subject =
        String(questionUpdate.subject || '').trim() || 'General';
      const topic = String(questionUpdate.topic || '').trim() || null;
      const difficulty = ['easy', 'moderate', 'hard'].includes(
        String(questionUpdate.difficulty || '').toLowerCase()
      )
        ? String(questionUpdate.difficulty).toLowerCase()
        : 'moderate';

      const questionPayload = {
        question_en: qEn,
        question_hi: String(questionUpdate.question_hi || '').trim() || null,
        options_en: optsEn,
        options_hi: optsHi,
        correct_option: Math.min(
          3,
          Math.max(0, Number(questionUpdate.correct_option ?? 0))
        ),
        explanation_en:
          String(questionUpdate.explanation_en || '').trim() || null,
        explanation_hi:
          String(questionUpdate.explanation_hi || '').trim() || null,
        section_name: subject,
        subject,
        chapter_name: topic,
        topic,
        difficulty,
      };

      const { data: qData, error: qErr } = await runWithColumnFallback(
        questionPayload,
        (safePayload) =>
          auth.db
            .from('questions')
            .update(safePayload)
            .eq('id', targetQuestionId)
            .select('*')
            .single()
      );

      if (qErr || !qData) {
        return NextResponse.json(
          { error: qErr?.message || 'Failed to update question.' },
          { status: 500 }
        );
      }
      updatedQuestion = qData;
    }

    const requestedStatus = ['open', 'resolved', 'dismissed'].includes(
      String(status || '').toLowerCase()
    )
      ? String(status).toLowerCase()
      : 'resolved';

    const buildStatusPayload = (targetStatus) =>
      targetStatus === 'open'
        ? { status: 'open', resolved_at: null, resolved_by: null }
        : {
            status: targetStatus,
            resolved_at: new Date().toISOString(),
            resolved_by: auth.user.id,
          };

    let finalStatus = requestedStatus;
    let dismissedFallback = false;

    let statusUpdate = await runWithColumnFallback(
      buildStatusPayload(requestedStatus),
      (safePayload) =>
        auth.db
          .from('question_reports')
          .update(safePayload)
          .eq('id', reportId)
    );

    if (
      statusUpdate.error &&
      requestedStatus === 'dismissed' &&
      (String(statusUpdate.error.message || '').includes('question_reports_status_check') ||
        statusUpdate.error.code === '23514')
    ) {
      finalStatus = 'resolved';
      dismissedFallback = true;
      statusUpdate = await runWithColumnFallback(
        buildStatusPayload('resolved'),
        (safePayload) =>
          auth.db
            .from('question_reports')
            .update(safePayload)
            .eq('id', reportId)
      );
    }

    if (statusUpdate.error) {
      return NextResponse.json(
        { error: statusUpdate.error.message },
        { status: 500 }
      );
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: updatedQuestion
        ? 'report_fixed_and_resolved'
        : requestedStatus === 'dismissed'
          ? 'report_dismissed'
          : `report_${finalStatus}`,
      entityType: 'question_report',
      entityId: reportId,
      summary: updatedQuestion
        ? 'Edited reported question and resolved report'
        : `Updated report status to ${requestedStatus}`,
    });

    revalidateReportRoutes();
    return NextResponse.json({
      status: finalStatus,
      requestedStatus,
      dismissed: requestedStatus === 'dismissed',
      dismissedFallback,
      question: updatedQuestion,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to update report' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    let id = searchParams.get('id');
    if (!id) {
      try {
        const body = await request.json();
        id = body?.reportId || body?.id;
      } catch {
        id = null;
      }
    }

    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    const { error } = await auth.db
      .from('question_reports')
      .delete()
      .eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateReportRoutes();
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete report' },
      { status: 500 }
    );
  }
}
