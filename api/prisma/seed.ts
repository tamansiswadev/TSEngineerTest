import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { hashPassword } from '../src/auth/password';

export const SEED_PASSWORD = 'demo1234';

export const SEED_USERS = {
  andi: { name: 'dr. Andi Wijaya', email: 'andi@tamanhospital.test', role: 'DOCTOR' },
  sari: { name: 'Sari Wulandari', email: 'sari@tamanhospital.test', role: 'NURSE' },
  budi: { name: 'Budi Santoso', email: 'budi@tamanhospital.test', role: 'NURSE' },
  rina: { name: 'Rina Puspita', email: 'rina@tamanhospital.test', role: 'REGISTRATION' },
  dimas: { name: 'Dimas Pratama', email: 'dimas@tamanhospital.test', role: 'PHARMACY' },
  tono: { name: 'Tono Hartono', email: 'tono@tamanhospital.test', role: 'IT' },
} as const;

export const SEED_PATIENTS = [
  { mrn: 'RM-004812', name: 'Alya Rahmawati', birthDate: '1990-04-12' },
  { mrn: 'RM-004813', name: 'Bima Saputra', birthDate: '1985-11-02' },
  { mrn: 'RM-004814', name: 'Citra Lestari', birthDate: '2001-07-23' },
  { mrn: 'RM-004815', name: 'Daffa Hidayat', birthDate: '1972-01-30' },
  { mrn: 'RM-004816', name: 'Eka Permata', birthDate: '1995-09-15' },
  { mrn: 'RM-004817', name: 'Farhan Maulana', birthDate: '1968-03-08' },
  { mrn: 'RM-004818', name: 'Gita Anjani', birthDate: '2010-12-19' },
  { mrn: 'RM-004819', name: 'Hendra Kusuma', birthDate: '1959-06-01' },
];

export async function seed(prisma: PrismaClient): Promise<void> {
  const passwordHash = await hashPassword(SEED_PASSWORD);
  const users = {} as Record<keyof typeof SEED_USERS, { id: string }>;
  for (const [key, u] of Object.entries(SEED_USERS)) {
    users[key as keyof typeof SEED_USERS] = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, passwordHash },
    });
  }

  const patients: { id: string }[] = [];
  for (const p of SEED_PATIENTS) {
    patients.push(
      await prisma.patient.upsert({
        where: { mrn: p.mrn },
        update: {},
        create: { mrn: p.mrn, name: p.name, birthDate: new Date(p.birthDate) },
      }),
    );
  }

  if ((await prisma.queueEntry.count()) === 0) {
    const clinics = ['General', 'Internal Medicine', 'Pediatrics'];
    for (const [i, p] of patients.slice(0, 5).entries()) {
      await prisma.queueEntry.create({
        data: {
          number: `A-${String(i + 1).padStart(3, '0')}`,
          clinic: clinics[i % clinics.length],
          status: i < 2 ? 'DONE' : i === 2 ? 'CALLED' : 'WAITING',
          patientId: p.id,
        },
      });
    }
  }

  if ((await prisma.bed.count()) === 0) {
    const beds = [
      { ward: 'Melati', code: '1A', patient: 5, diagnosis: 'Dengue fever' },
      { ward: 'Melati', code: '1B', patient: 6, diagnosis: 'Type 2 diabetes' },
      { ward: 'Melati', code: '2A', patient: null, diagnosis: null },
      { ward: 'Mawar', code: '1A', patient: 7, diagnosis: 'Pneumonia' },
      { ward: 'Mawar', code: '1B', patient: null, diagnosis: null },
      { ward: 'Mawar', code: '2A', patient: 3, diagnosis: 'Post-op appendectomy' },
    ];
    for (const b of beds) {
      await prisma.bed.create({
        data: { ward: b.ward, code: b.code, diagnosis: b.diagnosis, patientId: b.patient === null ? null : patients[b.patient].id },
      });
    }
  }

  if ((await prisma.prescription.count()) === 0) {
    await prisma.prescription.createMany({
      data: [
        { drug: 'Paracetamol 500 mg', dose: '3x1 after meals', patientId: patients[5].id, prescribedById: users.andi.id },
        { drug: 'Metformin 500 mg', dose: '2x1', patientId: patients[6].id, prescribedById: users.andi.id },
        { drug: 'Amoxicillin 500 mg', dose: '3x1 for 5 days', patientId: patients[7].id, prescribedById: users.andi.id },
        { drug: 'Omeprazole 20 mg', dose: '1x1 before breakfast', patientId: patients[3].id, prescribedById: users.andi.id, status: 'DISPENSED' },
      ],
    });
  }

  if ((await prisma.report.count()) === 0) {
    await prisma.report.createMany({
      data: [
        {
          reporterId: users.sari.id,
          description: 'Bed board does not refresh after a transfer. I had to reload twice before Mawar 2A showed the new patient.',
          pageUrl: 'http://localhost:3000/ward',
        },
        {
          reporterId: users.dimas.id,
          description: 'Pharmacy page shows an error banner for stock levels every morning.',
          pageUrl: 'http://localhost:3000/pharmacy',
        },
        {
          reporterId: users.rina.id,
          description: 'Dashboard says 5 patients in queue, but the registration queue has only 3 left. It seems to count patients who are already done.',
          pageUrl: 'http://localhost:3000/dashboard',
        },
      ],
    });
  }
}

async function main(): Promise<void> {
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  try {
    await seed(prisma);
    console.log('Seed done. Password for every demo account:', SEED_PASSWORD);
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1]?.endsWith('seed.ts')) {
  void main();
}
