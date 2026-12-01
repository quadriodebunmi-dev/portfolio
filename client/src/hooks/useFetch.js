import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';

export function useFetch(path, { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, loading: enabled, error: null });
  const load = useCallback(async () => {
    if (!enabled || !path) return;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      setState({ data: await api.get(path), loading: false, error: null });
    } catch (e) {
      setState({ data: null, loading: false, error: e });
    }
  }, [path, enabled]);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}
