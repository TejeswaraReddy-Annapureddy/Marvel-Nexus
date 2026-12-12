import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ProgressState, WatchStatus } from '../types/progress';
import {
  emptyProgress, loadProgress, parseProgress, saveProgress, serializeProgress, setMany, setStatus as applyStatus,
} from '../utils/progress';

interface ProgressApi {
  state: ProgressState;
  setStatus: (id: string, status: WatchStatus) => void;
  setManyStatus: (ids: readonly string[], status: WatchStatus) => void;
  reset: () => void;
  exportJson: () => string;
  importJson: (json: string) => void; // throws Error with a readable message
  persisted: boolean;
}

const Ctx = createContext<ProgressApi | null>(null);
const store = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ProgressState>(() => loadProgress(store()));
  const [persisted, setPersisted] = useState(true);

  useEffect(() => {
    setPersisted(saveProgress(store(), state));
  }, [state]);

  const setStatus = useCallback((id: string, status: WatchStatus) => setState((s) => applyStatus(s, id, status)), []);
  const setManyStatus = useCallback((ids: readonly string[], status: WatchStatus) => setState((s) => setMany(s, ids, status)), []);
  const reset = useCallback(() => setState(emptyProgress()), []);
  const importJson = useCallback((json: string) => setState(parseProgress(json)), []);

  const api = useMemo<ProgressApi>(
    () => ({ state, setStatus, setManyStatus, reset, exportJson: () => serializeProgress(state), importJson, persisted }),
    [state, setStatus, setManyStatus, reset, importJson, persisted],
  );
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useProgress(): ProgressApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useProgress must be used inside ProgressProvider');
  return v;
}
