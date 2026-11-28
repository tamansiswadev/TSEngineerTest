import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { IsString, IsUrl, MaxLength, MinLength } from 'class-validator';
import { SessionGuard } from '../auth/session.guard';
import { CurrentUser, type SessionUser } from '../auth/session-user';
import { PrismaService } from '../prisma/prisma.service';

class CreateReportDto {
  @IsString() @MinLength(5) @MaxLength(2000) description!: string;
  @IsUrl({ require_tld: false }) pageUrl!: string;
}

// WIP: first draft of "Report to IT". Screenshot, status flow and the agent API are not built yet.
@Controller('reports')
@UseGuards(SessionGuard)
export class ReportsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  create(@CurrentUser() user: SessionUser, @Body() body: CreateReportDto) {
    return this.prisma.report.create({
      data: { description: body.description, pageUrl: body.pageUrl, reporterId: user.id },
    });
  }

  @Get()
  list() {
    return this.prisma.report.findMany({
      orderBy: { createdAt: 'desc' },
      include: { reporter: { select: { id: true, name: true, email: true, role: true } } },
    });
  }
}
