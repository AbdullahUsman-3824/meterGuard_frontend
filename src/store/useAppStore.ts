import { create } from 'zustand';
import { Meter, Reading } from '../types';
import {
  loadMeters,
  saveMeters,
  loadReadings,
  saveReadings,
} from '../services/storage';

type AppState = {
  meters: Meter[];
  readings: Reading[];
  selectedMeterId: string | null;
  hydrated: boolean;

  // Lifecycle
  hydrate: () => Promise<void>;

  // Meter actions
  addMeter: (meter: Meter) => void;
  updateMeter: (meter: Meter) => void;
  deleteMeter: (id: string) => void;
  setSelectedMeter: (id: string | null) => void;

  // Reading actions
  addReading: (reading: Reading) => void;
  deleteReading: (id: string) => void;
};

export const useAppStore = create<AppState>((set, get) => ({
  meters: [],
  readings: [],
  selectedMeterId: null,
  hydrated: false,

  hydrate: async () => {
    const [meters, readings] = await Promise.all([
      loadMeters(),
      loadReadings(),
    ]);
    set({ meters, readings, selectedMeterId: meters[0]?.id ?? null, hydrated: true });
  },

  addMeter: (meter) => {
    const meters = [...get().meters, meter];
    set({ meters });
    saveMeters(meters);
    // Auto-select first meter
    if (get().selectedMeterId === null) {
      set({ selectedMeterId: meter.id });
    }
  },

  updateMeter: (updated) => {
    const meters = get().meters.map((m) => (m.id === updated.id ? updated : m));
    set({ meters });
    saveMeters(meters);
  },

  deleteMeter: (id) => {
    const meters = get().meters.filter((m) => m.id !== id);
    // Also remove all readings for that meter
    const readings = get().readings.filter((r) => r.meterId !== id);
    // Update selectedMeterId if needed
    const selectedMeterId =
      get().selectedMeterId === id ? (meters[0]?.id ?? null) : get().selectedMeterId;
    set({ meters, readings, selectedMeterId });
    saveMeters(meters);
    saveReadings(readings);
  },

  setSelectedMeter: (id) => {
    set({ selectedMeterId: id });
  },

  addReading: (reading) => {
    const readings = [...get().readings, reading];
    set({ readings });
    saveReadings(readings);
  },

  deleteReading: (id) => {
    const readings = get().readings.filter((r) => r.id !== id);
    set({ readings });
    saveReadings(readings);
  },
}));
