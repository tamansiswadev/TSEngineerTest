import Link from 'next/link';
import type { AuditEntry } from '@/lib/reports';
import { apiGet } from '@/lib/api';
import { formatDateTime } from '@/lib/format';

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const entries = await apiGet<AuditEntry[]>(`/admin/audit-log${token ? `?tokenId=${encodeURIComponent(token)}` : ''}`);
  return (
    <>
      <h1>Audit log</h1>
      {token && (
        <p>
          One token only. <Link href="/it/audit">Show all</Link>
        </p>
      )}
      <table className="table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Token</th>
            <th>Action</th>
            <th>Report</th>
            <th>IP</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id}>
              <td className="muted">{formatDateTime(e.createdAt)}</td>
              <td>
                <Link href={`/it/audit?token=${e.tokenId}`}>{e.tokenName}</Link>
              </td>
              <td>
                <code className={e.action.endsWith('refused') ? 'refused' : undefined}>{e.action}</code>
              </td>
              <td>{e.reportId ? <Link href={`/reports/${e.reportId}`}>{e.reportId.slice(0, 10)}…</Link> : ''}</td>
              <td className="muted">{e.ip}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {entries.length === 0 && <p className="muted">No agent activity yet.</p>}
    </>
  );
}
