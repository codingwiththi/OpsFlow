import { BadRequestException } from '@nestjs/common';
import { hasTransitionCondition } from './transition-condition';

export type GraphPhase = {
  id: string;
  order: number;
  isTerminal: boolean;
};

export type GraphTransition = {
  fromPhaseId: string;
  toPhaseId: string;
  condition?: string | null;
};

export function assertProcessCanPublish(
  phases: GraphPhase[],
  transitions: GraphTransition[],
): void {
  if (phases.length < 2) {
    throw new BadRequestException(
      'Publique o processo somente com pelo menos duas fases',
    );
  }

  const terminals = phases.filter((phase) => phase.isTerminal);
  if (terminals.length === 0) {
    throw new BadRequestException(
      'O processo precisa de ao menos uma fase terminal',
    );
  }

  const start = [...phases].sort((a, b) => a.order - b.order)[0];
  if (!start || start.isTerminal) {
    throw new BadRequestException('A fase inicial não pode ser terminal');
  }

  const phaseIds = new Set(phases.map((phase) => phase.id));
  for (const transition of transitions) {
    if (
      !phaseIds.has(transition.fromPhaseId) ||
      !phaseIds.has(transition.toPhaseId)
    ) {
      throw new BadRequestException(
        'Há transição apontando para fase de outro processo',
      );
    }
    if (transition.fromPhaseId === transition.toPhaseId) {
      throw new BadRequestException('Transição não pode ligar a fase a si mesma');
    }
    if (hasTransitionCondition(transition.condition)) {
      throw new BadRequestException(
        'Condições de transição ainda não são avaliadas; omita o campo condition',
      );
    }
  }

  const outgoing = new Map<string, string[]>();
  for (const phase of phases) {
    outgoing.set(phase.id, []);
  }
  for (const transition of transitions) {
    outgoing.get(transition.fromPhaseId)?.push(transition.toPhaseId);
  }

  for (const phase of phases) {
    const count = outgoing.get(phase.id)?.length ?? 0;
    if (phase.isTerminal && count > 0) {
      throw new BadRequestException(
        'Fase terminal não pode ter transição de saída',
      );
    }
    if (!phase.isTerminal && count === 0) {
      throw new BadRequestException(
        'Toda fase não terminal precisa de ao menos uma transição de saída',
      );
    }
  }

  const reachableFromStart = collectReachable(start.id, outgoing);
  const terminalIds = new Set(terminals.map((phase) => phase.id));
  const startReachesTerminal = [...reachableFromStart].some((phaseId) =>
    terminalIds.has(phaseId),
  );

  if (!startReachesTerminal) {
    throw new BadRequestException(
      'A fase inicial precisa alcançar uma fase terminal',
    );
  }

  for (const phaseId of reachableFromStart) {
    const reachesTerminal = [...collectReachable(phaseId, outgoing)].some((id) =>
      terminalIds.has(id),
    );
    if (!reachesTerminal) {
      throw new BadRequestException(
        'Toda fase alcançável a partir da inicial precisa chegar a uma fase terminal',
      );
    }
  }
}

function collectReachable(
  startId: string,
  outgoing: Map<string, string[]>,
): Set<string> {
  const seen = new Set<string>();
  const stack = [startId];

  while (stack.length > 0) {
    const current = stack.pop();
    if (!current || seen.has(current)) {
      continue;
    }

    seen.add(current);
    for (const next of outgoing.get(current) ?? []) {
      stack.push(next);
    }
  }

  return seen;
}
