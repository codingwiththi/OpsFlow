import { Test } from '@nestjs/testing';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { HealthService } from './health.service';

describe('HealthService', () => {
  it('retorna ok quando o banco responde', async () => {
    const prisma = {
      isHealthy: jest.fn().mockResolvedValue(true),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        HealthService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    const service = moduleRef.get(HealthService);
    const report = await service.check();

    expect(prisma.isHealthy).toHaveBeenCalledTimes(1);
    expect(report.status).toBe('ok');
    expect(report.app.status).toBe('ok');
    expect(report.db.status).toBe('up');
    expect(report.timestamp).toEqual(expect.any(String));
  });
});
