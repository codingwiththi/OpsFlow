export type DomainErrorKind =
  | 'validation'
  | 'unauthorized'
  | 'not_found'
  | 'conflict';

export abstract class DomainError extends Error {
  abstract readonly kind: DomainErrorKind;

  protected constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class InvalidGraphError extends DomainError {
  readonly kind = 'validation' as const;

  constructor(message: string) {
    super(message);
  }
}

export class UnsupportedConditionError extends DomainError {
  readonly kind = 'validation' as const;

  constructor(
    message = 'Condições de transição ainda não são avaliadas; omita o campo condition',
  ) {
    super(message);
  }
}

export class InvalidTransitionError extends DomainError {
  readonly kind = 'conflict' as const;

  constructor(message: string) {
    super(message);
  }
}

export class TransitionConditionConflictError extends DomainError {
  readonly kind = 'conflict' as const;

  constructor(message = 'Condições de transição ainda não são avaliadas') {
    super(message);
  }
}

export class ConflictError extends DomainError {
  readonly kind = 'conflict' as const;

  constructor(message: string) {
    super(message);
  }
}

export class ConcurrencyConflictError extends DomainError {
  readonly kind = 'conflict' as const;

  constructor(
    message = 'O caso foi alterado por outro movimento; recarregue e tente de novo',
  ) {
    super(message);
  }
}

export class NotFoundError extends DomainError {
  readonly kind = 'not_found' as const;

  constructor(message: string) {
    super(message);
  }
}

export class DuplicateSlugError extends DomainError {
  readonly kind = 'conflict' as const;

  constructor(message = 'Já existe uma organização com este slug') {
    super(message);
  }
}

export class DuplicatePhaseOrderError extends DomainError {
  readonly kind = 'conflict' as const;

  constructor(message = 'Já existe uma fase com esta ordem') {
    super(message);
  }
}

export class DuplicateTransitionError extends DomainError {
  readonly kind = 'conflict' as const;

  constructor(message = 'Esta transição já existe') {
    super(message);
  }
}

export class DuplicateCaseCodeError extends DomainError {
  readonly kind = 'conflict' as const;

  constructor(message = 'Código de caso duplicado') {
    super(message);
  }
}

export class InvalidCredentialsError extends DomainError {
  readonly kind = 'unauthorized' as const;

  constructor(message = 'Credenciais inválidas') {
    super(message);
  }
}
