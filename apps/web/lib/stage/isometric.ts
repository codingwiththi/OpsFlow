export interface IsoPoint {
  x: number;
  y: number;
}

const TILE_WIDTH = 168;
const TILE_HEIGHT = 84;
const PHASE_SPACING_X = 250;
const PHASE_SPACING_Y = 18;

export function toIso(col: number, row: number): IsoPoint {
  return {
    x: (col - row) * (TILE_WIDTH / 2),
    y: (col + row) * (TILE_HEIGHT / 2),
  };
}

export function phaseLayout(order: number, total: number): IsoPoint {
  const stagger = total > 4 ? (order % 2) * 36 : 0;
  return {
    x: order * PHASE_SPACING_X,
    y: order * PHASE_SPACING_Y + stagger,
  };
}

export { PHASE_SPACING_X, TILE_HEIGHT, TILE_WIDTH };
