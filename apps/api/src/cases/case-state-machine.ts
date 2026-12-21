import { ConflictException } from '@nestjs/common';
import { CaseStatus, ProcessStatus } from '../generated/prisma/enums';

export function assertCaseCanMove(input: {
  caseStatus: CaseStatus;
  processStatus: ProcessStatus;
  transitionExists: boolean;
  transitionHasCondition?: boolean;
}): void {
  if (input.processStatus !== ProcessStatus.ACTIVE) {
    throw new ConflictException(
      'Casos só se movem em processos ACTIVE',
    );
  }

  if (
    input.caseStatus === CaseStatus.COMPLETED ||
    input.caseStatus === CaseStatus.CANCELLED
  ) {
    throw new ConflictException('Caso encerrado não pode mudar de fase');
  }

  if (!input.transitionExists) {
    throw new ConflictException(
      'Transição inválida para a fase atual do caso',
    );
  }

  if (input.transitionHasCondition) {
    throw new ConflictException(
      'Condições de transição ainda não são avaliadas',
    );
  }
}
