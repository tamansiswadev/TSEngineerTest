'use client';

import { useState } from 'react';
import { IMPACT_LABEL, LIMITS, REPORT_IMPACTS, type ReportImpact } from '@/lib/reports';
import styles from './report-to-it.module.css';

type Phase = 'closed' | 'form' | 'sending' | 'sent';

export interface ReportToITProps {
  /** Where the SIMRS API lives, as seen from the browser. */
  apiBase?: string;
  /** Link shown after sending, to the reporter's list. */
  myReportsHref?: string;
}

/**
 * The Report to IT button and form. The form works; what it sends is the previous developer's
 * draft: the description and the page URL. Impact is picked but not sent yet, and there is no
 * screenshot, build version, role or console errors. See the brief for what a report carries.
 */
export function ReportToIT({ apiBase = '/api/v1', myReportsHref = '/reports' }: ReportToITProps) {
  const [phase, setPhase] = useState<Phase>('closed');
  const [description, setDescription] = useState('');
  const [impact, setImpact] = useState<ReportImpact>('SLOWS_WORK');
  const [error, setError] = useState<string | null>(null);
  const [sentId, setSentId] = useState<string | null>(null);

  function open() {
    setError(null);
    setDescription('');
    setImpact('SLOWS_WORK');
    setPhase('form');
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPhase('sending');
    setError(null);
    try {
      const res = await fetch(`${apiBase}/reports`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ description: description.trim(), pageUrl: window.location.href }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError(body?.message ?? 'Could not send the report.');
        setPhase('form');
        return;
      }
      setSentId(body.id);
      setPhase('sent');
    } catch {
      setError('No connection. Try again.');
      setPhase('form');
    }
  }

  const close = () => setPhase('closed');

  return (
    <div data-report-to-it>
      {phase === 'closed' && (
        <button type="button" className={styles.fab} onClick={open}>
          Report to IT
        </button>
      )}
      {phase !== 'closed' && (
        <div className={styles.backdrop} role="dialog" aria-modal="true" aria-labelledby="rti-title">
          <div className={styles.panel}>
            <div className={styles.head}>
              <h2 id="rti-title">Report to IT</h2>
              <button type="button" className={styles.x} onClick={close} aria-label="Close">
                ×
              </button>
            </div>

            {(phase === 'form' || phase === 'sending') && (
              <form onSubmit={submit}>
                <label htmlFor="rti-desc">What went wrong?</label>
                <textarea
                  id="rti-desc"
                  required
                  minLength={LIMITS.descriptionMin}
                  maxLength={LIMITS.descriptionMax}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What you were doing, what you expected, what happened"
                />
                <fieldset className={styles.impact}>
                  <legend>Impact</legend>
                  {REPORT_IMPACTS.map((i) => (
                    <label key={i} className={impact === i ? styles.on : undefined}>
                      <input type="radio" name="impact" value={i} checked={impact === i} onChange={() => setImpact(i)} />
                      {IMPACT_LABEL[i]}
                    </label>
                  ))}
                </fieldset>
                {error && <p className={styles.error}>{error}</p>}
                <div className={styles.actions}>
                  <button type="button" onClick={close}>
                    Cancel
                  </button>
                  <button type="submit" className={styles.primary} disabled={phase === 'sending'}>
                    {phase === 'sending' ? 'Sending…' : 'Send'}
                  </button>
                </div>
              </form>
            )}

            {phase === 'sent' && sentId && (
              <div>
                <p>Sent. IT will look at it.</p>
                <p className={styles.muted}>Report {sentId}</p>
                <div className={styles.actions}>
                  <a href={`${myReportsHref}/${sentId}`}>Follow it in My reports</a>
                  <button type="button" className={styles.primary} onClick={close}>
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
