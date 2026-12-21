import { BadRequestException } from '@nestjs/common';

export type GraphPhase = {
  id: string;
  order: number;
  isTerminal: boolean;
};

export type GraphTransition = {
  fromPhaseId: string;
  toPhaseId: string;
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
    throw new BadRequestException(
      'A fase inicial não pode ser terminal',
    );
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
  }

  const outgoing = new Map<string, number>();
  for (const phase of phases) {
    outgoing.set(phase.id, 0);
  }
  for (const transition of transitions) {
    outgoing.set(
      transition.fromPhaseId,
      (outgoing.get(transition.fromPhaseId) ?? 0) + 1,
    );
  }

  for (const phase of phases) {
    const count = outgoing.get(phase.id) ?? 0;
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
}
