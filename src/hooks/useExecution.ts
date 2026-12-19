import { useCallback, useEffect, useState } from 'react';
import { SPEED_MS } from '../types/execution';
import type { ExecutionEvent, ExecutionStatus, Speed, Trace } from '../types/execution';

export interface ExecutionController<S> {
  trace: Trace<S> | null;
  index: number;
  event: ExecutionEvent<S> | null;
  total: number;
  status: ExecutionStatus;
  load: (nextTrace: Trace<S>, options?: { autoplay?: boolean }) => void;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  stepForward: () => void;
  stepBack: () => void;
  reset: () => void;
  clear: () => void;
}

interface ExecState<S> {
  trace: Trace<S> | null;
  index: number;
  status: ExecutionStatus;
}

const INITIAL_EXEC: ExecState<unknown> = {
  trace: null,
  index: 0,
  status: 'idle',
};

export function useExecution<S>(speed: Speed): ExecutionController<S> {
  const [exec, setExec] = useState<ExecState<S>>(INITIAL_EXEC as ExecState<S>);

  const total = exec.trace ? exec.trace.events.length : 0;
  const event = exec.trace && total > 0 ? exec.trace.events[Math.min(exec.index, total - 1)] : null;

  useEffect(() => {
    if (exec.status !== 'playing' || !exec.trace) return;
    const len = exec.trace.events.length;
    if (len <= 1 || exec.index >= len - 1) {
      setExec((prev) => (prev.status === 'playing' ? { ...prev, status: 'done' } : prev));
      return;
    }

    const delay = SPEED_MS[speed];
    const timer = window.setTimeout(() => {
      setExec((prev) => {
        if (prev.status !== 'playing' || !prev.trace) return prev;
        const maxIdx = prev.trace.events.length - 1;
        if (prev.index >= maxIdx) {
          return { ...prev, index: maxIdx, status: 'done' };
        }
        const nextIdx = prev.index + 1;
        return {
          ...prev,
          index: nextIdx,
          status: nextIdx >= maxIdx ? 'done' : 'playing',
        };
      });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [exec.status, exec.index, exec.trace, speed]);

  const load = useCallback((nextTrace: Trace<S>, options?: { autoplay?: boolean }) => {
    const len = nextTrace.events.length;
    const autoplay = options?.autoplay ?? false;
    setExec({
      trace: nextTrace,
      index: 0,
      status: len <= 1 ? 'done' : autoplay ? 'playing' : 'ready',
    });
  }, []);

  const play = useCallback(() => {
    setExec((prev) => {
      if (!prev.trace || prev.trace.events.length === 0) return prev;
      if (prev.trace.events.length === 1) return { ...prev, index: 0, status: 'done' };
      const restart = prev.status === 'done' || prev.index >= prev.trace.events.length - 1;
      return {
        ...prev,
        index: restart ? 0 : prev.index,
        status: 'playing',
      };
    });
  }, []);

  const pause = useCallback(() => {
    setExec((prev) => (prev.status === 'playing' ? { ...prev, status: 'paused' } : prev));
  }, []);

  const toggle = useCallback(() => {
    setExec((prev) => {
      if (!prev.trace || prev.trace.events.length === 0) return prev;
      if (prev.status === 'playing') {
        return { ...prev, status: 'paused' };
      }
      if (prev.trace.events.length === 1) return { ...prev, index: 0, status: 'done' };
      const restart = prev.status === 'done' || prev.index >= prev.trace.events.length - 1;
      return {
        ...prev,
        index: restart ? 0 : prev.index,
        status: 'playing',
      };
    });
  }, []);

  const stepForward = useCallback(() => {
    setExec((prev) => {
      if (!prev.trace || prev.trace.events.length === 0) return prev;
      const maxIdx = prev.trace.events.length - 1;
      const nextIdx = Math.min(prev.index + 1, maxIdx);
      return {
        ...prev,
        index: nextIdx,
        status: nextIdx >= maxIdx ? 'done' : 'paused',
      };
    });
  }, []);

  const stepBack = useCallback(() => {
    setExec((prev) => {
      if (!prev.trace || prev.trace.events.length === 0) return prev;
      const nextIdx = Math.max(prev.index - 1, 0);
      return {
        ...prev,
        index: nextIdx,
        status: 'paused',
      };
    });
  }, []);

  const reset = useCallback(() => {
    setExec((prev) => {
      if (!prev.trace) return prev;
      return {
        ...prev,
        index: 0,
        status: prev.trace.events.length <= 1 ? 'done' : 'paused',
      };
    });
  }, []);

  const clear = useCallback(() => {
    setExec(INITIAL_EXEC as ExecState<S>);
  }, []);

  return {
    trace: exec.trace,
    index: exec.index,
    event,
    total,
    status: exec.status,
    load,
    play,
    pause,
    toggle,
    stepForward,
    stepBack,
    reset,
    clear,
  };
}
