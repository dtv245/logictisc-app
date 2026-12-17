import { useCallback, useEffect, useRef, useState } from "react";

interface RequestState<T> {
  data?: T;
  error?: unknown;
  loading: boolean;
}

const IDLE = { loading: false } as const;

/**
 * SPLIT-08: an on-demand request whose newer call cancels the older one.
 * Results of a cancelled call are ignored; the request is cancelled on unmount.
 */
export function useAbortableRequest<T>() {
  const [state, setState] = useState<RequestState<T>>(IDLE);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const run = useCallback(async (load: (signal: AbortSignal) => Promise<T>) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setState({ loading: true });
    try {
      const data = await load(controller.signal);
      if (!controller.signal.aborted) setState((current) => ({ ...current, data }));
    } catch (error) {
      if (!controller.signal.aborted) setState((current) => ({ ...current, error }));
    } finally {
      if (!controller.signal.aborted) setState((current) => ({ ...current, loading: false }));
    }
  }, []);

  /** Shows data that needs no request (clears any previous error). */
  const show = useCallback((data: T) => {
    setState((current) => ({ ...current, data, error: undefined }));
  }, []);

  /** Cancels any request in flight and clears data, error and loading. */
  const reset = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setState(IDLE);
  }, []);

  return { ...state, run, show, reset };
}
