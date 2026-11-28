import { apiGet } from '@/lib/api';
import { formatTime } from '@/lib/format';
import type { QueueEntry, User } from '@/lib/types';
import { CallButton } from './call-button';

export default async function QueuePage() {
  const [{ user }, queue] = await Promise.all([apiGet<{ user: User }>('/auth/me'), apiGet<QueueEntry[]>('/queue')]);
  return (
    <>
      <h1>Registration queue</h1>
      <table className="table">
        <thead>
          <tr>
            <th>No.</th>
            <th>Patient</th>
            <th>Record no.</th>
            <th>Clinic</th>
            <th>Arrived</th>
            <th>Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {queue.map((q) => (
            <tr key={q.id}>
              <td>{q.number}</td>
              <td data-pii>{q.patient.name}</td>
              <td data-pii>{q.patient.mrn}</td>
              <td>{q.clinic}</td>
              <td>{formatTime(q.createdAt)}</td>
              <td>
                <span className="badge">{q.status}</span>
              </td>
              <td>{user.role === 'REGISTRATION' && q.status !== 'DONE' && <CallButton id={q.id} status={q.status} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
