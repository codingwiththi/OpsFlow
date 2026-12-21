'use client';

import type { StageRendererProps } from '@/lib/stage/types';
import { IsometricStageRenderer } from './IsometricStageRenderer';

/**
 * Contrato trocável do palco. A Release 2B poderá plugar Three.js/R3F
 * atrás desta mesma interface, sem alterar o host da página.
 */
export function StageRenderer(props: StageRendererProps) {
  return <IsometricStageRenderer {...props} />;
}

export type { StageRendererProps };
