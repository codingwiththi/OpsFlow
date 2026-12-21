import { describe, expect, it } from 'vitest';
import { phaseLayout, toIso } from './isometric';

describe('isometric layout', () => {
  it('projeta a origem no ponto zero', () => {
    expect(toIso(0, 0)).toEqual({ x: 0, y: 0 });
  });

  it('avança as fases em ordem crescente no eixo isométrico', () => {
    const first = phaseLayout(0, 3);
    const second = phaseLayout(1, 3);
    expect(second.x).toBeGreaterThan(first.x);
    expect(second.x - first.x).toBeGreaterThan(168);
  });
});
