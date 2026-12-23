import { Injectable } from '@nestjs/common';
import type { UnitOfWork } from '../../application/ports/unit-of-work';
import { prismaTransactionStorage } from './prisma-client';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaUnitOfWork implements UnitOfWork {
  constructor(private readonly prisma: PrismaService) {}

  run<T>(work: () => Promise<T>): Promise<T> {
    return this.prisma.$transaction((tx) =>
      prismaTransactionStorage.run(tx, work),
    );
  }
}
