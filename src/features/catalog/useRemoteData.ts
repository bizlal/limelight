import { useEffect, useState } from 'react';

export interface RemoteData<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

// The legacy ESLint parser treats this type-only tuple name as a runtime var.
// eslint-disable-next-line no-unused-vars
type RemoteLoader<T> = (...args: [AbortSignal]) => Promise<T>;

export function useRemoteData<T>(
  loader: RemoteLoader<T>,
  key: string
): RemoteData<T> {
  const [state, setState] = useState<RemoteData<T>>({
    data: null,
    loading: true,
    error: null,
  });
  useEffect(() => {
    const controller = new AbortController();
    setState({ data: null, loading: true, error: null });
    loader(controller.signal)
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({
          data: null,
          loading: false,
          error: error instanceof Error ? error.message : 'Request failed.',
        });
      });
    return () => controller.abort();
    // loader is deliberately keyed by a stable scalar supplied by the caller.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}
