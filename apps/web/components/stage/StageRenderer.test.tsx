import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { demoCases, demoGraph } from '@/lib/demo-stage';
import { StageRenderer } from './StageRenderer';

describe('StageRenderer', () => {
  it('renderiza o shell SVG isométrico com o contrato do palco', async () => {
    const onSelectPhase = vi.fn();
    const onSelectCase = vi.fn();
    const user = userEvent.setup();

    render(
      <StageRenderer
        graph={demoGraph}
        cases={demoCases}
        mode="live"
        theme="studio"
        selectedCaseId={null}
        onSelectPhase={onSelectPhase}
        onSelectCase={onSelectCase}
      />,
    );

    expect(screen.getByTestId('stage-renderer')).toHaveAttribute('data-mode', 'live');
    expect(screen.getByText('Triagem Comercial')).toBeInTheDocument();

    await user.click(screen.getByText('Validação Técnica'));
    expect(onSelectPhase).toHaveBeenCalledWith('phase-tech');
  });
});
