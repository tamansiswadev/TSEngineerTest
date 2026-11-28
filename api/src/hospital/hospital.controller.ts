import { Body, Controller, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { IsDateString, IsString, Matches } from 'class-validator';
import { SessionGuard } from '../auth/session.guard';
import { Roles } from '../auth/session-user';
import { notFound } from '../common/errors';
import { PrismaService } from '../prisma/prisma.service';

const PATIENT = { select: { id: true, mrn: true, name: true, birthDate: true } } as const;

/** Mock stock levels. The real numbers come from the pharmacy's stock system. */
const STOCK_LEVELS = [
  { drug: 'Amoxicillin 500 mg', onHand: 12, reorderAt: 50 },
  { drug: 'Paracetamol 500 mg', onHand: 420, reorderAt: 100 },
  { drug: 'Omeprazole 20 mg', onHand: 85, reorderAt: 40 },
  { drug: 'Metformin 500 mg', onHand: 30, reorderAt: 60 },
] as const;

function startOfTodayWib(): Date {
  const nowWib = new Date(Date.now() + 7 * 3600_000);
  return new Date(Date.UTC(nowWib.getUTCFullYear(), nowWib.getUTCMonth(), nowWib.getUTCDate()) - 7 * 3600_000);
}

@Controller()
@UseGuards(SessionGuard)
export class HospitalController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('dashboard')
  async dashboard() {
    const [waiting, occupied, beds, pending] = await Promise.all([
      this.prisma.queueEntry.count(),
      this.prisma.bed.count({ where: { patientId: { not: null } } }),
      this.prisma.bed.count(),
      this.prisma.prescription.count({ where: { status: 'PENDING' } }),
    ]);
    return { queueWaiting: waiting, bedsOccupied: occupied, bedsTotal: beds, prescriptionsPending: pending };
  }

  @Get('queue')
  queue() {
    return this.prisma.queueEntry.findMany({
      orderBy: { createdAt: 'asc' },
      select: { id: true, number: true, clinic: true, status: true, createdAt: true, patient: PATIENT },
    });
  }

  @Post('queue/:id/call')
  @Roles('REGISTRATION')
  @HttpCode(200)
  async call(@Param('id') id: string) {
    const entry = await this.prisma.queueEntry.findUnique({ where: { id } });
    if (!entry) throw notFound('Queue entry');
    return this.prisma.queueEntry.update({ where: { id }, data: { status: entry.status === 'WAITING' ? 'CALLED' : 'DONE' } });
  }

  @Get('wards')
  @Roles('DOCTOR', 'NURSE', 'IT')
  beds() {
    return this.prisma.bed.findMany({
      orderBy: [{ ward: 'asc' }, { code: 'asc' }],
      select: { id: true, ward: true, code: true, diagnosis: true, patient: PATIENT },
    });
  }

  @Get('prescriptions')
  @Roles('DOCTOR', 'PHARMACY', 'IT')
  prescriptions() {
    return this.prisma.prescription.findMany({
      orderBy: { createdAt: 'desc' },
      select: { id: true, drug: true, dose: true, status: true, createdAt: true, patient: PATIENT, prescribedBy: { select: { name: true } } },
    });
  }

  @Get('pharmacy/stock-levels')
  @Roles('DOCTOR', 'PHARMACY', 'IT')
  stockLevels() {
    return STOCK_LEVELS;
  }

  @Post('prescriptions/:id/dispense')
  @Roles('PHARMACY')
  @HttpCode(200)
  async dispense(@Param('id') id: string) {
    const p = await this.prisma.prescription.findUnique({ where: { id } });
    if (!p) throw notFound('Prescription');
    return this.prisma.prescription.update({ where: { id }, data: { status: 'DISPENSED' } });
  }
}

class CheckinDto {
  @IsString() @Matches(/^RM-\d{6}$/) mrn!: string;
  @IsDateString() birthDate!: string;
}

/** Self check-in kiosk in the lobby. Patients use it without logging in. */
@Controller('kiosk')
export class KioskController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('checkin')
  @HttpCode(200)
  async checkin(@Body() body: CheckinDto) {
    const patient = await this.prisma.patient.findUnique({ where: { mrn: body.mrn } });
    if (!patient || patient.birthDate.toISOString().slice(0, 10) !== body.birthDate.slice(0, 10)) {
      throw notFound('Patient with this record number and birth date');
    }
    const today = await this.prisma.queueEntry.count({ where: { createdAt: { gte: startOfTodayWib() } } });
    const entry = await this.prisma.queueEntry.create({
      data: { number: `K-${String(today + 1).padStart(3, '0')}`, clinic: 'General', patientId: patient.id },
    });
    return { number: entry.number, clinic: entry.clinic, patientName: patient.name };
  }
}
