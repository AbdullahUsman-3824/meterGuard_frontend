import AsyncStorage from "@react-native-async-storage/async-storage";
import { Meter, Reading } from "../types";

const METERS_KEY = "mg_meters";
const READINGS_KEY = "mg_readings";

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

// --- Meters ---

export async function loadMeters(): Promise<Meter[]> {
  try {
    const raw = await safeGetItem(METERS_KEY);
    return raw ? (JSON.parse(raw) as Meter[]) : [];
  } catch {
    return [];
  }
}

export async function saveMeters(meters: Meter[]): Promise<void> {
  await safeSetItem(METERS_KEY, JSON.stringify(meters));
}

// --- Readings ---

export async function loadReadings(): Promise<Reading[]> {
  try {
    const raw = await safeGetItem(READINGS_KEY);
    return raw ? (JSON.parse(raw) as Reading[]) : [];
  } catch {
    return [];
  }
}

export async function saveReadings(readings: Reading[]): Promise<void> {
  await safeSetItem(READINGS_KEY, JSON.stringify(readings));
}
