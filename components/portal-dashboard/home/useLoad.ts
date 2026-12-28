"use client";

import { useCallback, useEffect, useState } from "react";

/** Loads once, then again on reload(); the last good data stays on screen while it does. */
export function useLoad<T>(load: (token: string) => Promise<T>) {
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true });
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const token = localStorage.getItem("token");
    (token ? load(token) : Promise.reject(new Error("You are not signed in.")))
      .then((data) => !cancelled && setState({ data, error: null, loading: false }))
      .catch((e: unknown) => !cancelled && setState((s) => ({ data: s.data, error: e instanceof Error ? e.message : "Could not load this.", loading: false })));
    return () => { cancelled = true; };
  }, [load, nonce]);
  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, reload };
}
