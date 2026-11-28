import Link from 'next/link';
import { IMPACT_LABEL, REPORT_STATUSES, STATUS_LABEL, type ReportStatus, type ReportView } from '@/lib/reports';
import { apiGet } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import type { User } from '@/lib/types';

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const filter = REPORT_STATUSES.includes(status as ReportStatus) ? (status as ReportStatus) : undefined;
  const [{ user }, reports] = await Promise.all([
    apiGet<{ user: User }>('/auth/me'),
    apiGet<ReportView[]>(`/reports${filter ? `?status=${filter}` : ''}`),
  ]);
  const isIT = user.role === 'IT';

  return (
    <>
      <h1>{isIT ? 'IT reports' : 'My reports'}</h1>
      <div className="row" style={{ marginBottom: 12 }}>
        <Link className={`pill ${!filter ? 'on' : ''}`} href="/reports">
          All
        </Link>
        {REPORT_STATUSES.map((s) => (
          <Link key={s} className={`pill ${filter === s ? 'on' : ''}`} href={`/reports?status=${s}`}>
            {STATUS_LABEL[s]}
          </Link>
        ))}
      </div>
      {reports.length === 0 && <p className="muted">No reports yet. Use the Report to IT button on any page.</p>}
      {reports.map((r) => (
        <Link className="card report-row" key={r.id} href={`/reports/${r.id}`}>
          <div className="row">
            <span className={`status s-${r.status}`}>{STATUS_LABEL[r.status]}</span>
            {r.impact === 'BLOCKS_CARE' && <span className="status urgent">{IMPACT_LABEL[r.impact]}</span>}
            <span className="muted">{formatDateTime(r.createdAt)}</span>
            {isIT && r.reporter && <span className="muted">· {r.reporter.name}</span>}
            {(r.comments ?? []).length > 0 && <span className="muted">· {r.comments.length} message(s)</span>}
          </div>
          <div className="clamp">{r.description}</div>
        </Link>
      ))}
    </>
  );
}
