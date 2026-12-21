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
});
