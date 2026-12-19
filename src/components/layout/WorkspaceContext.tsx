import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

interface WorkspaceContextValue {
  subtitle: string;
  setSubtitle: (text: string) => void;
  registerReset: (fn: (() => void) | null) => void;
  triggerReset: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({
  initialSubtitle,
  children,
}: {
  initialSubtitle: string;
  children: ReactNode;
}) {
  const [subtitle, setSubtitleState] = useState(initialSubtitle);
  const resetRef = useRef<(() => void) | null>(null);

  const setSubtitle = useCallback((text: string) => {
    setSubtitleState(text);
  }, []);

  const registerReset = useCallback((fn: (() => void) | null) => {
    resetRef.current = fn;
  }, []);

  const triggerReset = useCallback(() => {
    resetRef.current?.();
  }, []);

  const value = useMemo(
    () => ({ subtitle, setSubtitle, registerReset, triggerReset }),
    [subtitle, setSubtitle, registerReset, triggerReset],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
