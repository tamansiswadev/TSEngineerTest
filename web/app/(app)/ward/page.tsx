import { apiGet } from '@/lib/api';
import { ageOn } from '@/lib/format';
import type { Bed } from '@/lib/types';

export default async function WardPage() {
  const beds = await apiGet<Bed[]>('/wards');
  const wards = [...new Set(beds.map((b) => b.ward))];
  return (
    <>
      <h1>Ward board</h1>
      {wards.map((ward) => (
        <section key={ward}>
          <h2>{ward}</h2>
          <div className="beds">
            {beds
              .filter((b) => b.ward === ward)
              .map((b) => (
                <div className={`card bed ${b.patient ? '' : 'empty'}`} key={b.id}>
                  <div className="row">
                    <strong>Bed {b.code}</strong>
                    {!b.patient && <span className="badge">Empty</span>}
                  </div>
                  {b.patient && (
                    <>
                      <div data-pii>{b.patient.name}</div>
                      <div className="muted">
                        <span data-pii>{b.patient.mrn}</span> · {ageOn(b.patient.birthDate)} y
                      </div>
                      <div className="muted" data-pii>
                        {b.diagnosis}
                      </div>
                    </>
                  )}
                </div>
              ))}
          </div>
        </section>
      ))}
    </>
  );
}
