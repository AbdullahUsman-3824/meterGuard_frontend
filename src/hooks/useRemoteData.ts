import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, api } from "../services/api";
import { loadSnapshot, saveSnapshot } from "../services/authStorage";
import { useAuthStore } from "../store/useAuthStore";

export type RemoteState<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
  code: string | null;
  /** Extra fields the server sent with the error, e.g. { required, available }. */
  details: unknown;
  offline: boolean;
  reload: () => Promise<void>;
};

/**
 * Fetches cloud data with an offline-safe fallback to the last saved snapshot.
 * A failed network call never discards previously loaded data.
 */
export function useRemoteData<T>(
  cacheKey: string,
  loader: (token: string) => Promise<T>,
): RemoteState<T> {
  const token = useAuthStore((s) => s.token);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [details, setDetails] = useState<unknown>(null);
  const [offline, setOffline] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    setCode(null);
    setDetails(null);
    try {
      const result = await loader(token);
      if (!mounted.current) return;
      setData(result);
      setOffline(false);
      await saveSnapshot(cacheKey, result);
    } catch (err) {
      if (!mounted.current) return;
      if (err instanceof ApiError && err.isNetworkError) {
        const cached = await loadSnapshot<T>(cacheKey);
        if (!mounted.current) return;
        if (cached !== null) {
          setData(cached);
          setOffline(true);
          setError("You are offline - showing the last saved data.");
        } else {
          setOffline(true);
          setError(err.message);
        }
        setCode(err.code);
      } else if (err instanceof ApiError) {
        setError(err.message);
        setCode(err.code);
        setDetails(err.details ?? null);
        setOffline(false);
      } else {
        setError("Something went wrong. Please try again.");
        setCode("error");
        setOffline(false);
      }
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [cacheKey, loader, token]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, loading, error, code, details, offline, reload };
}

export function usePrediction() {
  return useRemoteData("prediction", api.getPrediction);
}

export function useAnomalyHistory() {
  return useRemoteData("anomaly_history", api.listAnomalyHistory);
}

export function usePredictionHistory() {
  return useRemoteData("prediction_history", api.getPredictionHistory);
}

export function useBills() {
  return useRemoteData("bills", api.listBills);
}
