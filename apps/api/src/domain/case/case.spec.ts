import {
  ConflictError,
  InvalidTransitionError,
  TransitionConditionConflictError,
} from '../shared/domain-error';
import { Case } from './case';

function openCase(): Case {
  const opened = Case.open({
    organizationId: 'org-1',
    processId: 'proc-1',
    startPhaseId: 'triagem',
    actorId: 'user-1',
    code: 'C-0001',
    title: 'Cliente Norte',
  });
  opened.assignId('case-1');
  opened.pullEvents();
  return opened;
}

describe('Case', () => {
  it('emite CaseCreated ao receber o identificador', () => {
    const opened = Case.open({
      organizationId: 'org-1',
      processId: 'proc-1',
      startPhaseId: 'triagem',
      actorId: 'user-1',
      code: 'C-0001',
      title: 'Cliente Norte',
    });
    opened.assignId('case-1');

    expect(opened.pullEvents()).toEqual([
      expect.objectContaining({ type: 'CaseCreated', caseId: 'case-1' }),
    ]);
  });

  it('move por transição válida e emite CaseMoved', () => {
    const current = openCase();
    current.move({
      actorId: 'user-1',
      processStatus: 'ACTIVE',
      targetPhaseId: 'tecnica',
      targetIsTerminal: false,
      transition: { id: 't1', condition: null },
    });

    expect(current.currentPhaseId).toBe('tecnica');
    expect(current.status).toBe('IN_PROGRESS');
    expect(current.pullEvents().map((event) => event.type)).toEqual(['CaseMoved']);
  });

  it('conclui o caso na fase terminal', () => {
    const current = openCase();
    current.move({
      actorId: 'user-1',
      processStatus: 'ACTIVE',
      targetPhaseId: 'fim',
      targetIsTerminal: true,
      transition: { id: 't2', condition: null },
    });

    expect(current.status).toBe('COMPLETED');
    expect(current.pullEvents().map((event) => event.type)).toEqual([
      'CaseMoved',
      'CaseCompleted',
    ]);
  });

  it('rejeita transição inexistente, caso encerrado e condition', () => {
    const current = openCase();

    expect(() =>
      current.move({
        actorId: 'user-1',
        processStatus: 'ACTIVE',
        targetPhaseId: 'fim',
        targetIsTerminal: true,
        transition: null,
      }),
    ).toThrow(InvalidTransitionError);

    expect(() =>
      current.move({
        actorId: 'user-1',
        processStatus: 'ACTIVE',
        targetPhaseId: 'tecnica',
        targetIsTerminal: false,
        transition: { id: 't1', condition: 'tier == alto' },
      }),
    ).toThrow(TransitionConditionConflictError);

    current.move({
      actorId: 'user-1',
      processStatus: 'ACTIVE',
      targetPhaseId: 'fim',
      targetIsTerminal: true,
      transition: { id: 't2', condition: null },
    });

    expect(() =>
      current.move({
        actorId: 'user-1',
        processStatus: 'ACTIVE',
        targetPhaseId: 'triagem',
        targetIsTerminal: false,
        transition: { id: 't3', condition: null },
      }),
    ).toThrow(ConflictError);
  });
});
