import { UnsupportedConditionError } from '../shared/domain-error';

export function hasTransitionCondition(
  condition: string | null | undefined,
): boolean {
  return Boolean(condition && condition.trim().length > 0);
}

export function assertTransitionConditionUnsupported(
  condition: string | null | undefined,
): void {
  if (hasTransitionCondition(condition)) {
    throw new UnsupportedConditionError();
  }
}
