import {
  ConflictError,
  InvalidGraphError,
  UnsupportedConditionError,
} from '../shared/domain-error';
import { Process } from './process';
import { assertProcessCanPublish } from './process-graph';

function draftProcess(): Process {
  return Process.rehydrate({
    id: 'proc-1',
    organizationId: 'org-1',
    name: 'Onboarding',
    description: null,
    status: 'DRAFT',
    phases: [
      {
        id: 'triagem',
        name: 'Triagem',
        order: 0,
        slaHours: null,
        capacity: null,
        estimatedHours: null,
        isTerminal: false,
      },
      {
        id: 'fim',
        name: 'Fim',
        order: 1,
        slaHours: null,
        capacity: null,
        estimatedHours: null,
        isTerminal: true,
      },
    ],
    transitions: [
      {
        id: 't1',
        fromPhaseId: 'triagem',
        toPhaseId: 'fim',
        label: null,
        condition: null,
      },
    ],
  });
}

describe('Process', () => {
  it('publica um grafo válido e impede nova edição', () => {
    const process = draftProcess();
    process.publish();

    expect(process.status).toBe('ACTIVE');
    expect(() => process.addPhase({ name: 'Extra', order: 2 })).toThrow(
      ConflictError,
    );
  });

  it('recusa condition na transição', () => {
    const process = draftProcess();
    expect(() =>
      process.addTransition({
        fromPhaseId: 'fim',
        toPhaseId: 'triagem',
        condition: 'sempre',
      }),
    ).toThrow(UnsupportedConditionError);
  });

  it('arquiva somente processo ACTIVE', () => {
    const process = draftProcess();
    expect(() => process.archive()).toThrow(ConflictError);
    process.publish();
    process.archive();
    expect(process.status).toBe('ARCHIVED');
  });
});

describe('assertProcessCanPublish', () => {
  const phases = [
    { id: 'triagem', order: 0, isTerminal: false },
    { id: 'go-live', order: 1, isTerminal: true },
  ];

  it('aceita um grafo com fase inicial, terminal e transição', () => {
    expect(() =>
      assertProcessCanPublish(phases, [
        { fromPhaseId: 'triagem', toPhaseId: 'go-live' },
      ]),
    ).not.toThrow();
  });

  it('rejeita processo sem fase terminal', () => {
    expect(() =>
      assertProcessCanPublish(
        [
          { id: 'a', order: 0, isTerminal: false },
          { id: 'b', order: 1, isTerminal: false },
        ],
        [{ fromPhaseId: 'a', toPhaseId: 'b' }],
      ),
    ).toThrow(InvalidGraphError);
  });

  it('rejeita grafo em que a fase inicial não alcança a terminal', () => {
    expect(() =>
      assertProcessCanPublish(
        [
          { id: 'inicio', order: 0, isTerminal: false },
          { id: 'ciclo', order: 1, isTerminal: false },
          { id: 'fim', order: 2, isTerminal: true },
        ],
        [
          { fromPhaseId: 'inicio', toPhaseId: 'ciclo' },
          { fromPhaseId: 'ciclo', toPhaseId: 'inicio' },
        ],
      ),
    ).toThrow(InvalidGraphError);
  });
});
