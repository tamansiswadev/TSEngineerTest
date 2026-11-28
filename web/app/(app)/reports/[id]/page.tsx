import Link from 'next/link';
import { CATEGORY_LABEL, IMPACT_LABEL, STATUS_LABEL, type ReportView } from '@/lib/reports';
import { apiGet } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import type { User } from '@/lib/types';
import { ReplyForm } from './reply-form';
import { StaffControls } from './staff-controls';

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ user }, r] = await Promise.all([apiGet<{ user: User }>('/auth/me'), apiGet<ReportView>(`/reports/${id}`)]);
  const isIT = user.role === 'IT';

  return (
    <>
      <p>
        <Link href="/reports">← Back</Link>
      </p>
      <h1>Report {r.id}</h1>
      <div className="row" style={{ marginBottom: 12 }}>
        <span className={`status s-${r.status}`}>{STATUS_LABEL[r.status]}</span>
        <span className={`status ${r.impact === 'BLOCKS_CARE' ? 'urgent' : ''}`}>{IMPACT_LABEL[r.impact]}</span>
        {r.category && <span className="status">{CATEGORY_LABEL[r.category]}</span>}
        <span className="muted">{formatDateTime(r.createdAt)}</span>
      </div>

      <div className="detail">
        <div>
          <div className="card">
            <p style={{ whiteSpace: 'pre-wrap', marginTop: 0 }}>{r.description}</p>
            <div className="muted">
              Page: {r.pageUrl}
              <br />
              Build: {r.buildId ?? 'unknown'} · Role: {r.reporterRole ?? 'unknown'}
              {isIT && r.reporter && (
                <>
                  <br />
                  Reporter: {r.reporter.name} ({r.reporter.email})
                </>
              )}
            </div>
          </div>

          <h2>Messages</h2>
          {(r.comments ?? []).length === 0 && <p className="muted">No messages yet.</p>}
          {(r.comments ?? []).map((c) => (
            <div key={c.id} className={`card msg m-${c.author}`}>
              <div className="muted">
                {c.author === 'AGENT' ? 'AI agent' : c.author === 'IT' ? `IT · ${c.authorName ?? ''}` : (c.authorName ?? 'Reporter')} · {formatDateTime(c.createdAt)}
              </div>
              <div style={{ whiteSpace: 'pre-wrap' }}>{c.body}</div>
            </div>
          ))}
          <ReplyForm id={r.id} hint={r.status === 'NEEDS_INFO' && !isIT ? 'IT needs more information. Reply below.' : null} />
        </div>

        <aside>
          {isIT && <StaffControls id={r.id} status={r.status} category={r.category} />}
          {isIT && r.pullRequestUrl && (
            <div className="card">
              <div className="muted" style={{ marginBottom: 6 }}>
                Fix from the agent
              </div>
              <a href={r.pullRequestUrl} target="_blank" rel="noreferrer">
                {r.pullRequestUrl.replace('https://github.com/', '')}
              </a>
              <p className="muted" style={{ marginBottom: 0 }}>
                Review and merge it on GitHub, deploy, then mark the report Resolved.
              </p>
            </div>
          )}
          {r.hasScreenshot && (
            <div className="card">
              <div className="muted" style={{ marginBottom: 6 }}>
                Screenshot (patient data hidden)
              </div>
              <a href={`/api/v1/reports/${r.id}/screenshot`} target="_blank" rel="noreferrer">
                <img src={`/api/v1/reports/${r.id}/screenshot`} alt="Screenshot from the report" style={{ width: '100%', borderRadius: 6 }} />
              </a>
            </div>
          )}
          {(r.consoleErrors ?? []).length > 0 && (
            <div className="card">
              <div className="muted" style={{ marginBottom: 6 }}>
                Console errors ({r.consoleErrors.length})
              </div>
              <ol className="errors">
                {r.consoleErrors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ol>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
