'use client';

import { useState } from 'react';

interface Ticket {
  number: string;
  clinic: string;
  patientName: string;
}

export function KioskForm() {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(null);
    const res = await fetch('/api/v1/kiosk/checkin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ mrn: form.get('mrn'), birthDate: form.get('birthDate') }),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) return setError(body?.message ?? 'Check-in failed. Please ask the registration desk.');
    setTicket(body);
  }

  if (ticket) {
    return (
      <div>
        <p>
          Hello, <strong data-pii>{ticket.patientName}</strong>
        </p>
        <div className="ticket">{ticket.number}</div>
        <p className="muted">{ticket.clinic} clinic. Please wait until your number is called.</p>
        <button onClick={() => setTicket(null)}>Done</button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit}>
      <div style={{ marginBottom: 12 }}>
        <label htmlFor="mrn">Medical record number</label>
        <input id="mrn" name="mrn" placeholder="RM-004812" required />
      </div>
      <div style={{ marginBottom: 12 }}>
        <label htmlFor="birthDate">Birth date</label>
        <input id="birthDate" name="birthDate" type="date" required />
      </div>
      {error && <p className="error">{error}</p>}
      <button className="primary" type="submit">
        Check in
      </button>
    </form>
  );
}
