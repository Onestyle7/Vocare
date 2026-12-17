import type { Node } from '@xyflow/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { RoadmapNodeData } from '../components/RoadmapTileNode';
import type { RoadmapNoteChanges, RoadmapNoteDto } from '../dal/schemas';

type CanvasNode = Node<RoadmapNodeData>;
type Persist = (changes: RoadmapNoteChanges) => Promise<boolean>;

function readNotes(nodes: CanvasNode[]): RoadmapNoteDto[] {
  return nodes
    .filter((node) => node.type === 'roadmapNote')
    .map(({ id, data, position }) => ({
      id,
      title: data.title,
      summary: data.summary,
      x: Math.round(position.x),
      y: Math.round(position.y),
      theme: data.noteTheme ?? 'rose',
      rotation: data.noteRotation ?? -1.8,
    }));
}

function diffNotes(saved: RoadmapNoteDto[], next: RoadmapNoteDto[]): RoadmapNoteChanges {
  const previous = new Map(saved.map((note) => [note.id, note]));
  const upsert = next.filter((note) => {
    const before = previous.get(note.id);
    previous.delete(note.id);
    return !before || JSON.stringify(before) !== JSON.stringify(note);
  });
  return { upsert, delete: [...previous.keys()] };
}

export function useRoadmapNotes(nodes: CanvasNode[], persist: Persist) {
  const notes = useMemo(() => readNotes(nodes), [nodes]);
  const saved = useRef(notes);
  const observed = useRef(notes);
  const queue = useRef<Promise<boolean> | null>(null);
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');

  // Compute each patch after the preceding response, including when undo
  // follows a drag or deletion before the first request has finished.
  const save = useCallback(
    async (next: RoadmapNoteDto[], fromDialog = false) => {
      const previous = queue.current;
      const request = (async () => {
        if (previous) await previous;
        const changes = diffNotes(saved.current, next);
        if (!changes.upsert.length && !changes.delete.length) return true;
        try {
          if (!(await persist(changes))) return false;
          saved.current = next;
          return true;
        } catch {
          return false;
        }
      })();
      queue.current = request;
      setStatus('saving');
      const success = await request;
      if (queue.current === request) {
        queue.current = null;
        const unsavedCanvas =
          fromDialog && JSON.stringify(saved.current) !== JSON.stringify(observed.current);
        setStatus(success || (fromDialog && !unsavedCanvas) ? 'idle' : 'error');
      }
      return success;
    },
    [persist]
  );

  useEffect(() => {
    if (nodes.some((node) => node.type === 'roadmapNote' && node.dragging)) return;
    if (JSON.stringify(notes) === JSON.stringify(observed.current)) return;
    observed.current = notes;
    if (!queue.current && JSON.stringify(notes) === JSON.stringify(saved.current)) {
      setStatus('idle');
      return;
    }
    void save(notes);
  }, [nodes, notes, save]);

  useEffect(() => {
    if (status === 'idle') return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [status]);

  return {
    status,
    saveDraft: (nextNodes: CanvasNode[]) => save(readNotes(nextNodes), true),
    retry: () => save(notes),
  };
}
