import { BadRequestException } from '@nestjs/common';
import { assertProcessCanPublish } from './process-graph';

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
    ).toThrow(BadRequestException);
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
    ).toThrow(BadRequestException);
  });

  it('rejeita ramo alcançável que nunca chega a uma terminal', () => {
    expect(() =>
      assertProcessCanPublish(
        [
          { id: 'inicio', order: 0, isTerminal: false },
          { id: 'fim', order: 1, isTerminal: true },
          { id: 'desvio', order: 2, isTerminal: false },
          { id: 'desvio-b', order: 3, isTerminal: false },
        ],
        [
          { fromPhaseId: 'inicio', toPhaseId: 'fim' },
          { fromPhaseId: 'inicio', toPhaseId: 'desvio' },
          { fromPhaseId: 'desvio', toPhaseId: 'desvio-b' },
          { fromPhaseId: 'desvio-b', toPhaseId: 'desvio' },
        ],
      ),
    ).toThrow(BadRequestException);
  });

  it('rejeita transição com condition enquanto não houver avaliador', () => {
    expect(() =>
      assertProcessCanPublish(phases, [
        {
          fromPhaseId: 'triagem',
          toPhaseId: 'go-live',
          condition: 'tier == alto',
        },
      ]),
    ).toThrow(BadRequestException);
  });
});
