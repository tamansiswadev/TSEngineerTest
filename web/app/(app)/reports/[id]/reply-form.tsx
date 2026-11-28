'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function ReplyForm({ id, hint }: { id: string; hint: string | null }) {
  const router = useRouter();
  const [body, setBody] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const res = await fetch(`/api/v1/reports/${id}/comments`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ body }),
    });
    setPending(false);
    if (!res.ok) return setError((await res.json().catch(() => null))?.message ?? 'Could not send.');
    setBody('');
    router.refresh();
  }

  return (
    <form onSubmit={send} className="card">
      {hint && <p className="hint">{hint}</p>}
      <label htmlFor="reply">Reply</label>
      <textarea id="reply" rows={3} required value={body} onChange={(e) => setBody(e.target.value)} />
      {error && <p className="error">{error}</p>}
      <button className="primary" style={{ marginTop: 8 }} disabled={pending}>
        {pending ? 'Sending…' : 'Send reply'}
      </button>
    </form>
  );
}
