import { Prisma } from '../../generated/prisma/client';
import {
  DomainError,
  DuplicateCaseCodeError,
  DuplicatePhaseOrderError,
  DuplicateSlugError,
  DuplicateTransitionError,
} from '../../domain/shared/domain-error';

export function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

export function rethrowUnique(
  error: unknown,
  kind: 'slug' | 'phase-order' | 'transition' | 'case-code',
): never {
  if (error instanceof DomainError) {
    throw error;
  }

  if (isUniqueViolation(error)) {
    if (kind === 'slug') throw new DuplicateSlugError();
    if (kind === 'phase-order') throw new DuplicatePhaseOrderError();
    if (kind === 'transition') throw new DuplicateTransitionError();
    throw new DuplicateCaseCodeError();
  }

  throw error;
}
