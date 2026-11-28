import { apiGet } from '@/lib/api';
import { formatTime } from '@/lib/format';
import type { Prescription, User } from '@/lib/types';
import { DispenseButton } from './dispense-button';
import { StockBanner } from './stock-banner';

export default async function PharmacyPage() {
  const [{ user }, orders] = await Promise.all([apiGet<{ user: User }>('/auth/me'), apiGet<Prescription[]>('/prescriptions')]);
  return (
    <>
      <h1>Pharmacy orders</h1>
      <StockBanner />
      <table className="table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Patient</th>
            <th>Drug</th>
            <th>Dose</th>
            <th>Prescriber</th>
            <th>Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>{formatTime(o.createdAt)}</td>
              <td>
                <span data-pii>{o.patient.name}</span>
                <div className="muted" data-pii>
                  {o.patient.mrn}
                </div>
              </td>
              <td>{o.drug}</td>
              <td>{o.dose}</td>
              <td>{o.prescribedBy.name}</td>
              <td>
                <span className="badge">{o.status}</span>
              </td>
              <td>{user.role === 'PHARMACY' && o.status === 'PENDING' && <DispenseButton id={o.id} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
