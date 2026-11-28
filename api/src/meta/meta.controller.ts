import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';

@Controller('meta')
export class MetaController {
  constructor(private readonly config: ConfigService<Env, true>) {}

  /** Public. Which build is running, so a bug report can say which version it came from. */
  @Get()
  meta() {
    return {
      build_id: this.config.get('BUILD_ID', { infer: true }),
      environment: process.env.NODE_ENV ?? 'development',
      server_time: new Date().toISOString(),
    };
  }
}
