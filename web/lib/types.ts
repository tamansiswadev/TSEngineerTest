export type Role = 'DOCTOR' | 'NURSE' | 'REGISTRATION' | 'PHARMACY' | 'IT';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Patient {
  id: string;
  mrn: string;
  name: string;
  birthDate: string;
}

export interface QueueEntry {
  id: string;
  number: string;
  clinic: string;
  status: 'WAITING' | 'CALLED' | 'DONE';
  createdAt: string;
  patient: Patient;
}

export interface Bed {
  id: string;
  ward: string;
  code: string;
  diagnosis: string | null;
  patient: Patient | null;
}

export interface Prescription {
  id: string;
  drug: string;
  dose: string;
  status: 'PENDING' | 'DISPENSED';
  createdAt: string;
  patient: Patient;
  prescribedBy: { name: string };
}

export interface Dashboard {
  queueWaiting: number;
  bedsOccupied: number;
  bedsTotal: number;
  prescriptionsPending: number;
}
