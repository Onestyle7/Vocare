'use client';

import { ArrowDown, ArrowUp, ChevronRight } from 'lucide-react';
import { useState } from 'react';

import {
  phaseRows,
  type PlanNode,
  type SaveOrder,
  type StepRow,
  stepStatusLabels,
} from '../stepOrder';

type Props = {
  nodes: PlanNode[];
  onOpen: (node: PlanNode, origin: HTMLElement) => void;
  onMove?: (phaseId: string, earlier: PlanNode, later: PlanNode) => ReturnType<SaveOrder>;
  saving: boolean;
};

export function RoadmapStepList({ nodes, onOpen, onMove, saving }: Props) {
  const [notice, setNotice] = useState({ error: false, message: '' });
  const phases = nodes
    .filter((node) => node.data.nodeKind === 'phase')
    .map((phase) => ({ phase, rows: phaseRows(phase, nodes) }));
  const included = new Set(phases.flatMap(({ rows }) => rows.map((row) => row.node.id)));
  const otherSteps = nodes.filter(
    (node) =>
      node.type === 'roadmapTile' && node.data.nodeKind !== 'phase' && !included.has(node.id)
  );

  async function move(phaseId: string, row: StepRow, up: boolean) {
    const neighbor = up ? row.previous : row.next;
    if (!neighbor || saving || !onMove) return;
    setNotice({ error: false, message: 'Zapisuję kolejność kroków…' });
    const result = await onMove(phaseId, up ? neighbor : row.node, up ? row.node : neighbor);
    if (result === 'saved') {
      setNotice({
        error: false,
        message: `Krok „${row.node.data.title}” przeniesiono ${up ? 'wyżej' : 'niżej'}.`,
      });
    } else {
      setNotice({
        error: true,
        message:
          result === 'conflict'
            ? 'Kolejność kroków się zmieniła. Odśwież plan i spróbuj ponownie.'
            : 'Nie udało się zapisać kolejności. Spróbuj ponownie.',
      });
    }
  }

  function renderRow(row: StepRow, phaseId?: string) {
    const { node, depth, previous, next } = row;
    const { title, stepStatus, stepType } = node.data;
    const status = stepStatus ?? 'NotStarted';
    return (
      <li
        key={node.id}
        className="flex items-center gap-1 border-t border-slate-200 pr-2"
        style={{ paddingInlineStart: Math.min(depth, 3) * 12 }}
      >
        <button
          type="button"
          aria-label={`Otwórz krok ${title}`}
          aria-haspopup="dialog"
          aria-describedby={`status-${node.id}`}
          onClick={(event) => onOpen(node, event.currentTarget)}
          className="min-w-0 flex-1 rounded-lg px-3 py-3 text-left wrap-anywhere hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-violet-700 sm:px-5"
        >
          <span className="block font-semibold">{title}</span>
          <span
            id={`status-${node.id}`}
            className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-slate-600"
          >
            <span
              className={
                status === 'Completed'
                  ? 'text-emerald-800'
                  : status === 'InProgress'
                    ? 'text-amber-800'
                    : ''
              }
            >
              {stepStatusLabels[status]}
            </span>
            {stepType === 'Optional' && <span>Opcjonalny</span>}
          </span>
        </button>
        {phaseId &&
          onMove &&
          (previous || next) &&
          [true, false].map((up) => {
            const Icon = up ? ArrowUp : ArrowDown;
            const label = `Przenieś krok „${title}” ${up ? 'wyżej' : 'niżej'}`;
            return (
              <button
                type="button"
                key={label}
                aria-label={label}
                title={label}
                aria-disabled={saving || !(up ? previous : next)}
                onClick={() => void move(phaseId, row, up)}
                className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-700 focus-visible:outline-2 focus-visible:outline-violet-700 enabled:hover:bg-violet-50 aria-disabled:cursor-default aria-disabled:text-slate-300"
              >
                <Icon className="size-5" aria-hidden />
              </button>
            );
          })}
      </li>
    );
  }
  return (
    <section
      aria-label="Etapy i kroki planu"
      className="absolute inset-0 overflow-y-auto overscroll-contain bg-slate-50 px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6"
    >
      <div className="mx-auto max-w-3xl space-y-4 pt-4">
        <p className="text-sm text-slate-700">
          Otwórz krok, aby zmienić jego status.
          {onMove &&
            phases.some(({ rows }) => rows.some((row) => row.next)) &&
            ' Strzałkami zmienisz kolejność kroków na tym samym poziomie w obrębie jednego etapu.'}
        </p>
        {phases.map(({ phase, rows }) => (
          <section
            key={phase.id}
            className="rounded-2xl border border-slate-200 bg-white shadow-xs"
          >
            <h2>
              <button
                type="button"
                aria-label={`Otwórz etap ${phase.data.title}`}
                aria-haspopup="dialog"
                onClick={(event) => onOpen(phase, event.currentTarget)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl p-3 text-left hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-violet-700 sm:px-5"
              >
                <span className="min-w-0 wrap-anywhere">
                  <span className="block text-sm font-semibold text-violet-800">
                    {phase.data.phase} · Ukończono{' '}
                    {rows.filter(({ node }) => node.data.stepStatus === 'Completed').length} z{' '}
                    {rows.length}
                  </span>
                  <span className="font-poppins text-lg font-semibold">{phase.data.title}</span>
                </span>
                <ChevronRight className="size-5 shrink-0" aria-hidden />
              </button>
            </h2>
            {rows.length ? (
              <ol>{rows.map((row) => renderRow(row, phase.id))}</ol>
            ) : (
              <p className="px-4 pb-4 text-slate-600">Ten etap nie ma jeszcze kroków.</p>
            )}
          </section>
        ))}
        {!!otherSteps.length && (
          <section className="rounded-2xl border border-slate-200 bg-white">
            <h2 className="p-3 text-lg font-semibold">Pozostałe kroki</h2>
            <ol>{otherSteps.map((node) => renderRow({ node, depth: 0 }))}</ol>
          </section>
        )}
        {!phases.length && !otherSteps.length && <p>W tym planie nie ma jeszcze kroków.</p>}
        <div
          role={notice.error ? 'alert' : 'status'}
          className={
            notice.error
              ? 'sticky bottom-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-900'
              : 'sr-only'
          }
        >
          {notice.message}
        </div>
      </div>
    </section>
  );
}
