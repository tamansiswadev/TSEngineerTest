'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CATEGORY_LABEL, REPORT_CATEGORIES, REPORT_STATUSES, STATUS_LABEL, type ReportCategory, type ReportStatus } from '@/lib/reports';

export function StaffControls({ id, status, category }: { id: string; status: ReportStatus; category: ReportCategory | null }) {
  const router = useRouter();
  const [s, setS] = useState(status);
  const [c, setC] = useState<ReportCategory | ''>(category ?? '');
  const [pending, setPending] = useState(false);

  async function send(body: { status: ReportStatus; category?: ReportCategory }) {
    setPending(true);
    await fetch(`/api/v1/reports/${id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    setPending(false);
    router.refresh();
  }

  const save = () => send({ status: s, ...(c ? { category: c } : {}) });

  return (
    <div className="card">
      {status === 'AWAITING_APPROVAL' && (
        <>
          <p className="muted" style={{ marginTop: 0 }}>
            Approving lets the agent write a fix and open a pull request.
          </p>
          <button className="primary" style={{ marginBottom: 12 }} onClick={() => send({ status: 'IN_PROGRESS' })} disabled={pending}>
            Approve fix
          </button>
        </>
      )}
      <label htmlFor="st">Status</label>
      <select id="st" value={s} onChange={(e) => setS(e.target.value as ReportStatus)}>
        {REPORT_STATUSES.map((x) => (
          <option key={x} value={x}>
            {STATUS_LABEL[x]}
          </option>
        ))}
      </select>
      <label htmlFor="cat" style={{ marginTop: 8 }}>
        Category
      </label>
      <select id="cat" value={c} onChange={(e) => setC(e.target.value as ReportCategory)}>
        <option value="">Not set</option>
        {REPORT_CATEGORIES.map((x) => (
          <option key={x} value={x}>
            {CATEGORY_LABEL[x]}
          </option>
        ))}
      </select>
      <button className="primary" style={{ marginTop: 10 }} onClick={save} disabled={pending}>
        {pending ? 'Saving…' : 'Save'}
      </button>
    </div>
  );
}
