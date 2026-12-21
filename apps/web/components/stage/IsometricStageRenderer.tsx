'use client';

import { useState } from 'react';
import type { StageRendererProps, StageTheme } from '@/lib/stage/types';
import { TILE_HEIGHT, TILE_WIDTH, phaseLayout } from '@/lib/stage/isometric';

function themeTokens(theme: StageTheme) {
  if (theme === 'glass') {
    return {
      canvas: 'bg-[#10141c]',
      platformTop: '#2a3344',
      platformSide: '#1b2230',
      platformEdge: 'rgba(148, 197, 255, 0.45)',
      platformSelected: '#8ec5ff',
      label: '#e8eef8',
      muted: '#9aa8bd',
      track: '#3ec6c0',
      trackRework: '#d7a15a',
      token: '#7dd3fc',
      tokenSelected: '#f8fafc',
    };
  }

  return {
    canvas: 'bg-transparent',
    platformTop: '#fffaf3',
    platformSide: '#d9cbb6',
    platformEdge: 'rgba(90, 72, 48, 0.28)',
    platformSelected: '#1f6f8b',
    label: '#1f2430',
    muted: '#6b6258',
    track: '#1f8f8a',
    trackRework: '#c4843a',
    token: '#1f6f8b',
    tokenSelected: '#0f3d4c',
  };
}

export function IsometricStageRenderer({
  graph,
  cases,
  mode,
  theme,
  selectedCaseId,
  onSelectPhase,
  onSelectCase,
}: StageRendererProps) {
  const tokens = themeTokens(theme);
  const phases = [...graph.phases].sort((a, b) => a.order - b.order);
  const [focusedPhaseId, setFocusedPhaseId] = useState<string | null>(null);
  const positions = new Map(
    phases.map((phase) => [phase.id, phaseLayout(phase.order, phases.length)]),
  );

  const width = Math.max(920, phases.length * 250 + 220);
  const height = 460;
  const spanX = Math.max(0, phases.length - 1) * 250;
  const originX = (width - spanX) / 2;
  const originY = 118;
  const selectedCase = cases.find((item) => item.id === selectedCaseId);

  return (
    <div
      className={`relative w-full overflow-hidden ${tokens.canvas}`}
      data-testid="stage-renderer"
      data-mode={mode}
      data-theme={theme}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Palco isométrico do processo"
        className="h-[460px] w-full"
      >
        <defs>
          <linearGradient id="opsflow-track" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={tokens.track} stopOpacity="0.2" />
            <stop offset="50%" stopColor={tokens.track} stopOpacity="1" />
            <stop offset="100%" stopColor={tokens.track} stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {graph.transitions.map((transition) => {
          const from = positions.get(transition.fromPhaseId);
          const to = positions.get(transition.toPhaseId);
          if (!from || !to) {
            return null;
          }

          const fromX = originX + from.x;
          const fromY = originY + from.y;
          const toX = originX + to.x;
          const toY = originY + to.y;
          const isRework = transition.kind === 'rework' || from.x > to.x;
          const x1 = isRework ? fromX : fromX + TILE_WIDTH / 2;
          const y1 = isRework ? fromY + TILE_HEIGHT + 28 : fromY + TILE_HEIGHT / 2;
          const x2 = isRework ? toX : toX - TILE_WIDTH / 2;
          const y2 = isRework ? toY + TILE_HEIGHT + 28 : toY + TILE_HEIGHT / 2;
          const midY = isRework ? Math.max(y1, y2) + 42 : (y1 + y2) / 2 - 22;

          return (
            <path
              key={transition.id}
              d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${midY} ${x2} ${y2}`}
              fill="none"
              stroke={isRework ? tokens.trackRework : tokens.track}
              strokeWidth={isRework ? 2.5 : 4}
              strokeLinecap="round"
              opacity={0.95}
              pointerEvents="none"
            />
          );
        })}

        {phases.map((phase) => {
          const point = positions.get(phase.id);
          if (!point) {
            return null;
          }

          const x = originX + point.x;
          const y = originY + point.y;
          const hw = TILE_WIDTH / 2;
          const hh = TILE_HEIGHT / 2;
          const depth = 20;
          const selected =
            focusedPhaseId === phase.id || selectedCase?.currentPhaseId === phase.id;
          const casesOnPhase = cases.filter((item) => item.currentPhaseId === phase.id);

          return (
            <g
              key={phase.id}
              transform={`translate(${x} ${y})`}
              className="cursor-pointer"
              onClick={() => {
                setFocusedPhaseId(phase.id);
                onSelectPhase(phase.id);
              }}
            >
              <polygon
                points={`0,${hh} ${hw},${hh * 2} 0,${hh * 2 + depth} ${-hw},${hh * 2}`}
                fill={tokens.platformSide}
              />
              <polygon
                points={`${-hw},${hh} 0,0 ${hw},${hh} 0,${hh * 2}`}
                fill={tokens.platformTop}
                stroke={selected ? tokens.platformSelected : tokens.platformEdge}
                strokeWidth={selected ? 2.5 : 1.5}
              />
              <text
                x={0}
                y={hh + 4}
                textAnchor="middle"
                fill={tokens.label}
                fontSize={13}
                fontWeight={600}
              >
                {phase.name}
              </text>
              <text
                x={0}
                y={hh + 22}
                textAnchor="middle"
                fill={tokens.muted}
                fontSize={11}
                className="tabular-nums"
              >
                {`${phase.queueCount ?? casesOnPhase.length} na fila`}
              </text>
              {casesOnPhase.map((item, index) => {
                const tokenSelected = item.id === selectedCaseId;
                return (
                  <g
                    key={item.id}
                    transform={`translate(${-20 + index * 18} ${hh * 2 + 34})`}
                    onClick={(event) => {
                      event.stopPropagation();
                      setFocusedPhaseId(phase.id);
                      onSelectCase(item.id);
                      onSelectPhase(phase.id);
                    }}
                  >
                    <circle
                      r={tokenSelected ? 8 : 6.5}
                      fill={tokenSelected ? tokens.tokenSelected : tokens.token}
                      stroke={tokenSelected ? tokens.token : tokens.platformTop}
                      strokeWidth={2}
                    />
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
