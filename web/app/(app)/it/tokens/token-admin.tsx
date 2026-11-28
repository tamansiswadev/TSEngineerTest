'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AGENT_SCOPES, LIMITS, type AgentScope, type AgentTokenView, type CreatedAgentToken } from '@/lib/reports';
import { formatDateTime } from '@/lib/format';

function state(t: AgentTokenView, now: number): { label: string; cls: string } {
  if (t.revokedAt) return { label: 'Revoked', cls: 'off' };
  if (new Date(t.expiresAt).getTime() <= now) return { label: 'Expired', cls: 'off' };
  return { label: 'Active', cls: 'ok' };
}

export function TokenAdmin({ initial, now }: { initial: AgentTokenView[]; now: number }) {
  const router = useRouter();
  const [name, setName] = useState('AI agent');
  const [scopes, setScopes] = useState<AgentScope[]>([...AGENT_SCOPES]);
  const [days, setDays] = useState(90);
  const [shown, setShown] = useState<CreatedAgentToken | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function call(path: string, body?: object) {
    setError(null);
    const res = await fetch(`/api/v1/admin/agent-tokens${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      setError(json?.message ?? 'Request failed.');
      return null;
    }
    router.refresh();
    return json;
  }

  return (
    <>
      {shown && (
        <div className="card once">
          <strong>Copy this token now. It will not be shown again.</strong>
          <code className="token">{shown.token}</code>
          <div className="row">
            <button onClick={() => navigator.clipboard.writeText(shown.token)}>Copy</button>
            <button onClick={() => setShown(null)}>I saved it</button>
          </div>
        </div>
      )}

      <form
        className="card"
        onSubmit={async (e) => {
          e.preventDefault();
          const created = await call('', { name, scopes, expiresInDays: days });
          if (created) setShown(created);
        }}
      >
        <h2 style={{ marginTop: 0 }}>New token</h2>
        <div className="grid3">
          <div>
            <label htmlFor="tname">Name</label>
            <input id="tname" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} />
          </div>
          <div>
            <label htmlFor="tdays">Expires in (days, max {LIMITS.tokenMaxDays})</label>
            <input id="tdays" type="number" min={1} max={LIMITS.tokenMaxDays} value={days} onChange={(e) => setDays(Number(e.target.value))} />
          </div>
          <fieldset className="scopes">
            <legend>Scopes</legend>
            {AGENT_SCOPES.map((s) => (
              <label key={s}>
                <input
                  type="checkbox"
                  checked={scopes.includes(s)}
                  onChange={(e) => setScopes(e.target.checked ? [...scopes, s] : scopes.filter((x) => x !== s))}
                />
                <code>{s}</code>
              </label>
            ))}
          </fieldset>
        </div>
        {error && <p className="error">{error}</p>}
        <button className="primary" disabled={scopes.length === 0}>
          Create token
        </button>
      </form>

      <table className="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Token</th>
            <th>Scopes</th>
            <th>State</th>
            <th>Expires</th>
            <th>Last used</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {initial.map((t) => {
            const st = state(t, now);
            const active = st.cls === 'ok';
            return (
              <tr key={t.id}>
                <td>
                  {t.name}
                  <div className="muted">by {t.createdBy}</div>
                </td>
                <td>
                  <code>{t.prefix}…</code>
                </td>
                <td className="muted">{t.scopes.join(', ')}</td>
                <td>
                  <span className={`tstate ${st.cls}`}>{st.label}</span>
                </td>
                <td className="muted">{formatDateTime(t.expiresAt)}</td>
                <td className="muted">{t.lastUsedAt ? `${formatDateTime(t.lastUsedAt)} · ${t.lastUsedIp ?? ''}` : 'Never'}</td>
                <td>
                  {active && (
                    <div className="row">
                      <button
                        onClick={async () => {
                          const created = await call(`/${t.id}/rotate`);
                          if (created) setShown(created);
                        }}
                      >
                        Rotate
                      </button>
                      <button className="danger" onClick={() => call(`/${t.id}/revoke`)}>
                        Revoke
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
