import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useRoadmapNotes } from '../hooks/useRoadmapNotes';

const note = (id: string, x = 1, dragging = false) => ({
  id,
  type: 'roadmapNote',
  data: {
    phase: '',
    title: 'SQL',
    timeline: '',
    summary: 'Ćwiczenia',
    noteTheme: 'sky' as const,
    noteRotation: 2.7,
  },
  position: { x, y: -8.3 },
  dragging,
});

afterEach(cleanup);

describe('useRoadmapNotes', () => {
  it('saves only the dragged note once the pointer is released', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    const { result, rerender } = renderHook((nodes) => useRoadmapNotes(nodes, persist), {
      initialProps: [note('a'), note('b')],
    });
    rerender([note('a', 60, true), note('b')]);
    expect(persist).not.toHaveBeenCalled();
    rerender([note('a', 75.6), note('b')]);
    await waitFor(() => expect(result.current.status).toBe('idle'));
    expect(persist).toHaveBeenCalledExactlyOnceWith({
      upsert: [
        { id: 'a', x: 76, y: -8, title: 'SQL', summary: 'Ćwiczenia', theme: 'sky', rotation: 2.7 },
      ],
      delete: [],
    });
  });

  it('keeps a failed dialog save separate from the graph and does not send its successful retry twice', async () => {
    const persist = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(true);
    const { result, rerender } = renderHook((nodes) => useRoadmapNotes(nodes, persist), {
      initialProps: [note('a')],
    });
    const draft = [note('a'), note('b')];
    await act(async () => {
      expect(await result.current.saveDraft(draft)).toBe(false);
    });
    expect(result.current.status).toBe('idle');
    rerender([note('a')]);
    expect(persist).toHaveBeenCalledTimes(1);
    await act(async () => {
      expect(await result.current.saveDraft(draft)).toBe(true);
    });
    rerender(draft);
    expect(persist).toHaveBeenCalledTimes(2);
    expect(persist.mock.calls[0][0]).toEqual(persist.mock.calls[1][0]);
  });

  it('serializes a deletion and undo even with a slow response', async () => {
    let finish!: (ok: boolean) => void;
    const pending = new Promise<boolean>((resolve) => {
      finish = resolve;
    });
    const persist = vi.fn().mockReturnValueOnce(pending).mockResolvedValue(true);
    const { result, rerender } = renderHook((nodes) => useRoadmapNotes(nodes, persist), {
      initialProps: [note('a')],
    });
    rerender([]);
    rerender([note('a')]);
    expect(persist).toHaveBeenCalledExactlyOnceWith({ upsert: [], delete: ['a'] });
    await act(async () => {
      finish(true);
      await pending;
    });
    await waitFor(() => expect(result.current.status).toBe('idle'));
    expect(persist).toHaveBeenLastCalledWith({
      upsert: [expect.objectContaining({ id: 'a' })],
      delete: [],
    });
  });

  it('warns before leaving after a failed deletion and retries the same patch', async () => {
    const persist = vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true);
    const { result, rerender } = renderHook((nodes) => useRoadmapNotes(nodes, persist), {
      initialProps: [note('a')],
    });
    rerender([]);
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(window.dispatchEvent(new Event('beforeunload', { cancelable: true }))).toBe(false);
    await act(async () => {
      await result.current.retry();
    });
    expect(persist.mock.calls[1][0]).toEqual({ upsert: [], delete: ['a'] });
    expect(result.current.status).toBe('idle');
    expect(window.dispatchEvent(new Event('beforeunload', { cancelable: true }))).toBe(true);
  });
});
