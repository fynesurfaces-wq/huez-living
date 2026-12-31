'use client';

import { useCallback, useState } from 'react';
import { defaultTableState, type TableState } from './data-table/DataTable';

/** Table state + extra filters, ready to spread into useList params. */
export function useTable<F extends Record<string, string>>(filters: F, overrides: Partial<TableState> = {}) {
  const [state, setState] = useState<TableState>(() => defaultTableState(overrides));
  const [f, setF] = useState<F>(filters);
  const onStateChange = useCallback((s: TableState) => setState(s), []);
  const setFilter = (k: keyof F, v: string) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setState((s) => ({ ...s, page: 1 }));
  };
  return { state, onStateChange, filters: f, setFilter, params: { ...state, ...f } };
}
