import { ConflictException } from '@nestjs/common';
import { CaseStatus, ProcessStatus } from '../generated/prisma/enums';
import { assertCaseCanMove } from './case-state-machine';

describe('assertCaseCanMove', () => {
  it('permite transição válida em processo ACTIVE', () => {
    expect(() =>
      assertCaseCanMove({
        caseStatus: CaseStatus.OPEN,
        processStatus: ProcessStatus.ACTIVE,
        transitionExists: true,
      }),
    ).not.toThrow();
  });

  it('rejeita transição inexistente', () => {
    expect(() =>
      assertCaseCanMove({
        caseStatus: CaseStatus.IN_PROGRESS,
        processStatus: ProcessStatus.ACTIVE,
        transitionExists: false,
      }),
    ).toThrow(ConflictException);
  });

  it('rejeita movimento de caso concluído', () => {
    expect(() =>
      assertCaseCanMove({
        caseStatus: CaseStatus.COMPLETED,
        processStatus: ProcessStatus.ACTIVE,
        transitionExists: true,
      }),
    ).toThrow(ConflictException);
  });

  it('recusa transição com condition enquanto não houver avaliador', () => {
    expect(() =>
      assertCaseCanMove({
        caseStatus: CaseStatus.OPEN,
        processStatus: ProcessStatus.ACTIVE,
        transitionExists: true,
        transitionHasCondition: true,
      }),
    ).toThrow(ConflictException);
  });
});
