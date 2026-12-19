import { useCallback, useRef, useState } from 'react';
import type { Speed, Trace } from '../types/execution';
import { useExecution } from './useExecution';

export function useStructureOps<S>(createInitial: () => S, speed: Speed) {
  const [original, setOriginal] = useState<S>(() => createInitial());
  const [committed, setCommitted] = useState<S>(() => original);
  const committedRef = useRef<S>(committed);
  committedRef.current = committed;

  const exec = useExecution<S>(speed);

  const run = useCallback(
    (generator: (current: S) => Trace<S>, options?: { autoplay?: boolean }) => {
      const trace = generator(committedRef.current);
      committedRef.current = trace.final;
      setCommitted(trace.final);
      exec.load(trace, { autoplay: options?.autoplay ?? true });
      return trace;
    },
    [exec],
  );

  const resetToOriginal = useCallback(() => {
    committedRef.current = original;
    setCommitted(original);
    exec.clear();
  }, [original, exec]);

  const rebuild = useCallback(
    (nextState: S) => {
      setOriginal(nextState);
      committedRef.current = nextState;
      setCommitted(nextState);
      exec.clear();
    },
    [exec],
  );

  const state = exec.event ? exec.event.state : committed;

  return {
    state,
    original,
    committed,
    exec,
    run,
    resetToOriginal,
    rebuild,
  };
}
