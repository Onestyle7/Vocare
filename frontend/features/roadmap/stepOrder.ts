import type { Node } from '@xyflow/react';

import type { RoadmapNodeData } from './components/RoadmapTileNode';

export type PlanNode = Node<RoadmapNodeData>;
export type SaveOrder = (
  earlierStepId: string,
  laterStepId: string
) => Promise<'saved' | 'conflict' | 'error'>;
export type StepRow = {
  node: PlanNode;
  depth: number;
  previous?: PlanNode;
  next?: PlanNode;
};

export const stepStatusLabels = {
  NotStarted: 'Nie rozpoczęto',
  InProgress: 'W trakcie',
  Completed: 'Ukończono',
} as const;

const compareSteps = (a: PlanNode, b: PlanNode) =>
  (a.data.stepOrderIndex ?? 0) - (b.data.stepOrderIndex ?? 0) || a.id.localeCompare(b.id);

export function phaseRows(phase: PlanNode, nodes: PlanNode[]): StepRow[] {
  const ids = new Set(phase.data.phaseSteps?.map((step) => step.id));
  const members = nodes
    .filter(
      (node) =>
        node.data.nodeKind === 'step' && node.data.persistenceId && ids.has(node.data.persistenceId)
    )
    .sort(compareSteps);
  const groups = new Map<string | null, PlanNode[]>();
  for (const step of members) {
    const parent = step.data.parentStepId ?? null;
    const siblings = groups.get(parent) ?? [];
    siblings.push(step);
    groups.set(parent, siblings);
  }
  const visited = new Set<string>();
  const rows: StepRow[] = [];
  function visit(parent: string | null, depth: number) {
    const siblings = groups.get(parent) ?? [];
    siblings.forEach((node, index) => {
      if (visited.has(node.id)) return;
      visited.add(node.id);
      rows.push({ node, depth, previous: siblings[index - 1], next: siblings[index + 1] });
      if (node.data.persistenceId) visit(node.data.persistenceId, depth + 1);
    });
  }
  visit(null, 0);
  // A prerequisite can belong to a different phase. Keep these steps reachable too.
  for (const parent of groups.keys()) if (parent && !ids.has(parent)) visit(parent, 0);
  for (const node of members) if (!visited.has(node.id)) visit(node.data.parentStepId ?? null, 0);
  return rows;
}

// The API normalizes only the reordered siblings. Keep all other positions and edits.
export function swapStepNodes(
  nodes: PlanNode[],
  phaseId: string,
  earlierId: string,
  laterId: string
) {
  const phase = nodes.find((node) => node.id === phaseId);
  if (!phase) return nodes;
  const rows = phaseRows(phase, nodes);
  const row = rows.find((item) => item.node.id === earlierId);
  if (!row?.next || row.next.id !== laterId) return nodes;
  const earlier = row.node;
  const later = row.next;
  const siblings = rows.filter(
    (item) => (item.node.data.parentStepId ?? null) === (earlier.data.parentStepId ?? null)
  );
  const order = new Map(
    siblings.map(({ node }, index) => [
      node.id === earlierId ? laterId : node.id === laterId ? earlierId : node.id,
      index,
    ])
  );
  return nodes.map((node) => {
    if (!order.has(node.id)) return node;
    return {
      ...node,
      position:
        node.id === earlierId
          ? later.position
          : node.id === laterId
            ? earlier.position
            : node.position,
      data: { ...node.data, stepOrderIndex: order.get(node.id) },
    };
  });
}
