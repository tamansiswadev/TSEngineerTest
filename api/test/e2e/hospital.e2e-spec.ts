import request from 'supertest';
import { createTestApp, loginAs, type TestContext } from '../helpers/test-app';
import { SEED_PATIENTS, SEED_USERS } from '../../prisma/seed';

describe('hospital', () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx?.close();
  });

  it('shows nurses the ward board', async () => {
    const cookie = await loginAs(ctx.app, SEED_USERS.sari.email);
    const res = await request(ctx.app.getHttpServer()).get('/api/v1/wards').set('Cookie', cookie).expect(200);
    expect(res.body.some((b: { patient: unknown }) => b.patient !== null)).toBe(true);
  });

  it('keeps registration staff out of the ward board', async () => {
    const cookie = await loginAs(ctx.app, SEED_USERS.rina.email);
    await request(ctx.app.getHttpServer()).get('/api/v1/wards').set('Cookie', cookie).expect(403);
  });

  it('lets pharmacy dispense a prescription', async () => {
    const pending = await ctx.prisma.prescription.findFirstOrThrow({ where: { status: 'PENDING' } });
    const cookie = await loginAs(ctx.app, SEED_USERS.dimas.email);
    const res = await request(ctx.app.getHttpServer())
      .post(`/api/v1/prescriptions/${pending.id}/dispense`)
      .set('Cookie', cookie)
      .expect(200);
    expect(res.body.status).toBe('DISPENSED');
  });

  it('checks a patient in at the kiosk without login', async () => {
    const p = SEED_PATIENTS[0];
    const res = await request(ctx.app.getHttpServer())
      .post('/api/v1/kiosk/checkin')
      .send({ mrn: p.mrn, birthDate: p.birthDate })
      .expect(200);
    expect(res.body.number).toMatch(/^K-\d{3}$/);
  });

  it('refuses a kiosk check-in with the wrong birth date', async () => {
    await request(ctx.app.getHttpServer())
      .post('/api/v1/kiosk/checkin')
      .send({ mrn: SEED_PATIENTS[0].mrn, birthDate: '2000-01-01' })
      .expect(404);
  });
});
