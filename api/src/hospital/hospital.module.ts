import { Module } from '@nestjs/common';
import { HospitalController, KioskController } from './hospital.controller';

@Module({ controllers: [HospitalController, KioskController] })
export class HospitalModule {}
