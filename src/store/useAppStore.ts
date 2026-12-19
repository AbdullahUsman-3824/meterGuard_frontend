import { create } from "zustand";
import { ApiError, api, isSessionExpiredError } from "../services/api";
import {
  clearServerCache,
  loadCachedMeters,
  loadCachedReadings,
  loadMeters,
  loadReadings,
  saveCachedMeters,
  saveCachedReadings,
} from "../services/storage";
import { Meter, MeterInput, Reading } from "../types";

type ReadingInput = {
  reading: number;
  recordedAt: string;
};

type AppState = {
  meters: Meter[];
  readings: Reading[];
  selectedMeterId: string | null;
  hydrated: boolean;
  syncing: boolean;
  syncError: string | null;

  // Lifecycle
  hydrate: () => Promise<void>;
  refresh: (token: string) => Promise<void>;
  reset: () => void;

  // Meter actions (saved on the backend)
  addMeter: (token: string, input: MeterInput) => Promise<Meter>;
  updateMeter: (token: string, id: string, input: MeterInput) => Promise<Meter>;
  deleteMeter: (token: string, id: string) => Promise<void>;
  setSelectedMeter: (id: string | null) => void;

  // Reading actions (saved on the backend)
  addReading: (
    token: string,
    meterId: string,
    input: ReadingInput,
  ) => Promise<Reading>;
  updateReading: (
    token: string,
    meterId: string,
    readingId: string,
    input: ReadingInput,
  ) => Promise<Reading>;
  deleteReading: (token: string, readingId: string) => Promise<void>;
};

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}

export const useAppStore = create<AppState>((set, get) => ({
  meters: [],
  readings: [],
  selectedMeterId: null,
  hydrated: false,
  syncing: false,
  syncError: null,

  hydrate: async () => {
    const [cachedMeters, cachedReadings, localMeters, localReadings] =
      await Promise.all([
        loadCachedMeters(),
        loadCachedReadings(),
        loadMeters(),
        loadReadings(),
      ]);
    const hasCache = cachedMeters.length > 0 || cachedReadings.length > 0;
    const meters = hasCache ? cachedMeters : localMeters;
    const readings = hasCache ? cachedReadings : localReadings;
    set({
      meters,
      readings,
      selectedMeterId: meters[0]?.id ?? null,
      hydrated: true,
    });
  },

  refresh: async (token) => {
    set({ syncing: true, syncError: null });
    try {
      const meters = await api.listMeters(token);
      const readingLists = await Promise.all(
        meters.map((meter) => api.listReadings(token, Number(meter.id))),
      );
      const readings = readingLists.flat();
      const selected = get().selectedMeterId;
      const selectedMeterId = meters.some((m) => m.id === selected)
        ? selected
        : (meters[0]?.id ?? null);
      set({ meters, readings, selectedMeterId, syncing: false });
      await Promise.all([
        saveCachedMeters(meters),
        saveCachedReadings(readings),
      ]);
    } catch (err) {
      if (err instanceof ApiError && isSessionExpiredError(err)) {
        // The auth layer is logging the user out; nothing to report here.
        set({ syncing: false });
        return;
      }
      const offline = err instanceof ApiError && err.isNetworkError;
      set({
        syncing: false,
        syncError: offline
          ? "You are offline - showing the last saved data."
          : errorMessage(err, "Could not load meters from the server."),
      });
    }
  },

  reset: () => {
    set({
      meters: [],
      readings: [],
      selectedMeterId: null,
      syncing: false,
      syncError: null,
    });
    void clearServerCache();
  },

  addMeter: async (token, input) => {
    const meter = await api.createMeter(token, input);
    const meters = [...get().meters, meter];
    const selectedMeterId = get().selectedMeterId ?? meter.id;
    set({ meters, selectedMeterId });
    await saveCachedMeters(meters);
    return meter;
  },

  updateMeter: async (token, id, input) => {
    const meter = await api.updateMeter(token, Number(id), input);
    const meters = get().meters.map((m) => (m.id === id ? meter : m));
    set({ meters });
    await saveCachedMeters(meters);
    return meter;
  },

  deleteMeter: async (token, id) => {
    await api.deleteMeter(token, Number(id));
    const meters = get().meters.filter((m) => m.id !== id);
    const readings = get().readings.filter((r) => r.meterId !== id);
    const selectedMeterId =
      get().selectedMeterId === id
        ? (meters[0]?.id ?? null)
        : get().selectedMeterId;
    set({ meters, readings, selectedMeterId });
    await Promise.all([
      saveCachedMeters(meters),
      saveCachedReadings(readings),
    ]);
  },

  setSelectedMeter: (id) => {
    set({ selectedMeterId: id });
  },

  addReading: async (token, meterId, input) => {
    const reading = await api.createReading(token, Number(meterId), {
      reading: input.reading,
      recorded_at: input.recordedAt,
    });
    const readings = [...get().readings, reading];
    set({ readings });
    await saveCachedReadings(readings);
    return reading;
  },

  updateReading: async (token, meterId, readingId, input) => {
    const updated = await api.updateReading(
      token,
      Number(meterId),
      Number(readingId),
      {
        reading: input.reading,
        recorded_at: input.recordedAt,
      },
    );
    const readings = get().readings.map((r) =>
      r.id === readingId ? updated : r,
    );
    set({ readings });
    await saveCachedReadings(readings);
    return updated;
  },

  deleteReading: async (token, readingId) => {
    const target = get().readings.find((r) => r.id === readingId);
    if (!target) return;
    await api.deleteReading(
      token,
      Number(target.meterId),
      Number(readingId),
    );
    const readings = get().readings.filter((r) => r.id !== readingId);
    set({ readings });
    await saveCachedReadings(readings);
  },
}));
