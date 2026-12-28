import { useCallback, useEffect, useState } from 'react';
import { api, errorText } from '../services/api';

export function useFetch(url, params) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  const key = JSON.stringify(params || {});
  useEffect(() => {
    if (!url) return undefined;
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    api.get(url, { params: JSON.parse(key), signal: controller.signal })
      .then((r) => setState({ data: r.data, loading: false, error: null }))
      .catch((e) => { if (!controller.signal.aborted) setState({ data: null, loading: false, error: errorText(e) }); });
    return () => controller.abort();
  }, [url, key, tick]);
  return { ...state, reload: useCallback(() => setTick((t) => t + 1), []) };
}
