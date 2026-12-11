import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/adminAuth';
import { buildQuestionExamLookup } from '@/lib/questionSharing';
import { logAdminAction } from '@/lib/auditLog';

function toCsv(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return '';
  const keys = Array.from(
    rows.reduce((set, row) => {
      Object.keys(row || {}).forEach((k) => set.add(k));
      return set;
    }, new Set())
  );
  const esc = (val) => {
    const str =
      val !== null && typeof val === 'object'
        ? JSON.stringify(val)
        : String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [
    keys.map(esc).join(','),
    ...rows.map((r) => keys.map((k) => esc(r[k])).join(',')),
  ].join('\n');
}

export async function GET(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: false });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const dataset = searchParams.get('dataset') || 'all';
    const format = searchParams.get('format') === 'csv' ? 'csv' : 'json';

    const db = auth.db;
    const output = {};

    if (dataset === 'exams' || dataset === 'all') {
      const [cats, exams] = await Promise.all([
        db.from('exam_categories').select('*').order('display_order'),
        db.from('exams').select('*').order('name'),
      ]);
      output.exam_categories = cats.data ?? [];
      output.exams = exams.data ?? [];
    }

    if (dataset === 'questions' || dataset === 'all') {
      const [qRes, lookup] = await Promise.all([
        db.from('questions').select('*').limit(10000),
        buildQuestionExamLookup(db),
      ]);
      output.questions = (qRes.data ?? []).map((q) => ({
        ...q,
        mapped_exam_ids: Array.from(lookup.examIdsByQuestion.get(q.id) ?? []),
      }));
    }

    if (dataset === 'tests' || dataset === 'all') {
      const testsRes = await db
        .from('mock_tests')
        .select('*')
        .order('created_at', { ascending: false });
      output.mock_tests = testsRes.data ?? [];
    }

    if (dataset === 'materials' || dataset === 'all') {
      const matRes = await db
        .from('pyq_materials')
        .select('*')
        .order('created_at', { ascending: false });
      output.pyq_materials = matRes.data ?? [];
    }

    await logAdminAction(db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: 'data_exported',
      entityType: 'backup',
      summary: `Exported backup dataset "${dataset}" as ${format.toUpperCase()}`,
    });

    if (format === 'csv' && dataset !== 'all') {
      const targetArray =
        dataset === 'exams'
          ? output.exams
          : dataset === 'questions'
            ? output.questions
            : dataset === 'tests'
              ? output.mock_tests
              : output.pyq_materials;

      const csvBody = toCsv(targetArray);
      return new NextResponse(csvBody, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="reemock-${dataset}-${new Date()
            .toISOString()
            .slice(0, 10)}.csv"`,
        },
      });
    }

    return new NextResponse(JSON.stringify(output, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="reemock-backup-${dataset}-${new Date()
          .toISOString()
          .slice(0, 10)}.json"`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Export failed.' },
      { status: 500 }
    );
  }
}
