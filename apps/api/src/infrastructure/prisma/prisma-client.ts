import { AsyncLocalStorage } from 'node:async_hooks';
import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from './prisma.service';

export const prismaTransactionStorage =
  new AsyncLocalStorage<Prisma.TransactionClient>();

export function prismaClient(
  prisma: PrismaService,
): Prisma.TransactionClient | PrismaService {
  return prismaTransactionStorage.getStore() ?? prisma;
}
