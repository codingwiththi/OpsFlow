import { Injectable } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { HealthReport } from './health.types';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<HealthReport> {
    const dbUp = await this.prisma.isHealthy();

    return {
      status: dbUp ? 'ok' : 'degraded',
      app: { status: 'ok' },
      db: { status: dbUp ? 'up' : 'down' },
      timestamp: new Date().toISOString(),
    };
  }
}
