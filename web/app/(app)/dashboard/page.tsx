import { apiGet } from '@/lib/api';
import type { Dashboard, User } from '@/lib/types';

export default async function DashboardPage() {
  const [{ user }, d] = await Promise.all([apiGet<{ user: User }>('/auth/me'), apiGet<Dashboard>('/dashboard')]);
  const stats = [
    ['Patients in queue', d.queueWaiting],
    ['Beds occupied', `${d.bedsOccupied} / ${d.bedsTotal}`],
    ['Prescriptions pending', d.prescriptionsPending],
  ];
  return (
    <>
      <h1>Good day, {user.name}</h1>
      <div className="stats">
        {stats.map(([label, value]) => (
          <div className="card" key={label}>
            <div className="muted">{label}</div>
            <div className="stat">{value}</div>
          </div>
        ))}
      </div>
    </>
  );
}
