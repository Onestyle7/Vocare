import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { RoadmapStepList } from '../components/RoadmapStepList';
import { phaseRows, type PlanNode, swapStepNodes } from '../stepOrder';

afterEach(cleanup);

function step(id: string, index: number, parentStepId: string | null = null): PlanNode {
  return {
    id: 'step-' + id,
    type: 'roadmapTile',
    position: { x: index * 10, y: 15 },
    data: {
      persistenceId: id,
      title: id,
      stepOrderIndex: index,
      parentStepId,
      phase: 'Etap 01',
      timeline: '',
      summary: '',
      nodeKind: 'step',
      stepStatus: 'NotStarted',
    },
  };
}
const phase: PlanNode = {
  ...step('phase', 0),
  id: 'phase',
  data: {
    ...step('phase', 0).data,
    nodeKind: 'phase',
    phaseSteps: ['A', 'B', 'C', 'D'].map((id) => ({
      title: id,
      id,
      stepType: 'Required',
      status: 'NotStarted',
    })),
  },
};
const a = step('A', 1),
  b = step('B', 8),
  c = step('C', 1, 'A'),
  d = step('D', 3, 'A'),
  other = step('other', 2);
const nodes = [phase, b, d, other, c, a];

describe('roadmap list', () => {
  it('groups children under parents and allows moves only between siblings within the same phase', () => {
    const rows = phaseRows(phase, nodes);
    expect(rows.map(({ node, depth }) => [node.id, depth])).toEqual([
      ['step-A', 0],
      ['step-C', 1],
      ['step-D', 1],
      ['step-B', 0],
    ]);
    expect(rows[0].next).toBe(b);
    expect(rows[2].previous).toBe(c);
    expect(rows[2].next).toBeUndefined();
    expect(swapStepNodes(nodes, phase.id, c.id, b.id)).toBe(nodes);
    expect(swapStepNodes(nodes, phase.id, b.id, a.id)).toBe(nodes);
  });
  it('swaps the two map slots, normalizes sibling order and preserves other edits', () => {
    const next = swapStepNodes(nodes, phase.id, a.id, b.id);
    const rows = phaseRows(phase, next);
    expect(rows.map(({ node }) => node.id)).toEqual([b.id, a.id, c.id, d.id]);
    expect(rows[0].node.position).toEqual(a.position);
    expect(rows[1].node.position).toEqual(b.position);
    expect(rows[0].node.data.stepOrderIndex).toBe(0);
    expect(rows[2].node).toBe(c);
    expect(next).toContain(other);
  });
  it('does not drop steps with an unavailable parent or a cyclic reference', () => {
    const rows = phaseRows(phase, [
      phase,
      step('A', 0, 'B'),
      step('B', 1, 'A'),
      step('C', 2, 'outside'),
    ]);
    expect(rows.map(({ node }) => node.id).sort()).toEqual([a.id, b.id, c.id]);
  });
  it('opens the same node from the list and keeps previous order if the save conflicts', async () => {
    const onOpen = vi.fn(),
      onMove = vi.fn().mockResolvedValue('conflict');
    render(<RoadmapStepList nodes={nodes} onOpen={onOpen} onMove={onMove} saving={false} />);
    const button = screen.getByRole('button', { name: 'Otwórz krok A' });
    fireEvent.click(button);
    expect(onOpen).toHaveBeenCalledWith(a, button);
    fireEvent.click(screen.getByRole('button', { name: 'Przenieś krok „A” wyżej' }));
    expect(onMove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Przenieś krok „B” wyżej' }));
    expect(onMove).toHaveBeenCalledWith(phase.id, a, b);
    expect((await screen.findByRole('alert')).textContent).toContain('Odśwież plan');
    expect(screen.getAllByRole('listitem')[0].textContent).toContain('A');
  });
});
