import { BadRequestException } from '@nestjs/common';

export function hasTransitionCondition(
  condition: string | null | undefined,
): boolean {
  return Boolean(condition && condition.trim().length > 0);
}

export function assertTransitionConditionUnsupported(
  condition: string | null | undefined,
): void {
  if (hasTransitionCondition(condition)) {
    throw new BadRequestException(
      'Condições de transição ainda não são avaliadas; omita o campo condition',
    );
  }
}
