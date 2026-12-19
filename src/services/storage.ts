import AsyncStorage from "@react-native-async-storage/async-storage";
import { Meter, Reading } from "../types";

const METERS_KEY = "mg_meters";
const READINGS_KEY = "mg_readings";
const CACHE_METERS_KEY = "mg_cache_meters";
const CACHE_READINGS_KEY = "mg_cache_readings";
const UPLOAD_STATE_KEY = "mg_upload_state";

export const SERVER_CACHE_KEYS = [CACHE_METERS_KEY, CACHE_READINGS_KEY];

export type UploadState = {
  meterMap: Record<string, number>;
  uploadedReadingIds: string[];
};

const memoryStore = new Map<string, string>();

function getWebStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

function getFallbackItem(key: string): string | null {
  const webStorage = getWebStorage();
  if (webStorage) {
    try {
      return webStorage.getItem(key);
    } catch {
      return null;
    }
  }
  return memoryStore.get(key) ?? null;
}

function setFallbackItem(key: string, value: string): void {
  const webStorage = getWebStorage();
  if (webStorage) {
    try {
      webStorage.setItem(key, value);
      return;
    } catch {
      // Ignore and continue to memory fallback.
    }
  }
  memoryStore.set(key, value);
}

async function safeGetItem(key: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return getFallbackItem(key);
  }
}

async function safeSetItem(key: string, value: string): Promise<void> {
  try {
    await AsyncStorage.setItem(key, value);
  } catch {
    setFallbackItem(key, value);
  }
}

async function safeRemoveItem(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    const webStorage = getWebStorage();
    if (webStorage) {
      try {
        webStorage.removeItem(key);
        return;
      } catch {
        // Ignore and fall through to memory store.
      }
    }
    memoryStore.delete(key);
  }
}

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await safeGetItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

// --- Local meter data (saved on the phone before accounts existed) ---

export async function loadMeters(): Promise<Meter[]> {
  return readJson<Meter[]>(METERS_KEY, []);
}

export async function saveMeters(meters: Meter[]): Promise<void> {
  await safeSetItem(METERS_KEY, JSON.stringify(meters));
}

export async function loadReadings(): Promise<Reading[]> {
  return readJson<Reading[]>(READINGS_KEY, []);
}

export async function saveReadings(readings: Reading[]): Promise<void> {
  await safeSetItem(READINGS_KEY, JSON.stringify(readings));
}

export async function clearLocalMetersAndReadings(): Promise<void> {
  await safeRemoveItem(METERS_KEY);
  await safeRemoveItem(READINGS_KEY);
}

// --- Last server copy, shown when offline ---

export async function loadCachedMeters(): Promise<Meter[]> {
  return readJson<Meter[]>(CACHE_METERS_KEY, []);
}

export async function saveCachedMeters(meters: Meter[]): Promise<void> {
  await safeSetItem(CACHE_METERS_KEY, JSON.stringify(meters));
}

export async function loadCachedReadings(): Promise<Reading[]> {
  return readJson<Reading[]>(CACHE_READINGS_KEY, []);
}

export async function saveCachedReadings(readings: Reading[]): Promise<void> {
  await safeSetItem(CACHE_READINGS_KEY, JSON.stringify(readings));
}

export async function clearServerCache(): Promise<void> {
  await safeRemoveItem(CACHE_METERS_KEY);
  await safeRemoveItem(CACHE_READINGS_KEY);
}

// --- Progress of the one-time upload of local data ---

export async function loadUploadState(): Promise<UploadState> {
  return readJson<UploadState>(UPLOAD_STATE_KEY, {
    meterMap: {},
    uploadedReadingIds: [],
  });
}

export async function saveUploadState(state: UploadState): Promise<void> {
  await safeSetItem(UPLOAD_STATE_KEY, JSON.stringify(state));
}

export async function clearUploadState(): Promise<void> {
  await safeRemoveItem(UPLOAD_STATE_KEY);
}
