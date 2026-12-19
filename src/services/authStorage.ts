import AsyncStorage from "@react-native-async-storage/async-storage";
import type { AuthUser } from "../types";
import { SERVER_CACHE_KEYS } from "./storage";

const TOKEN_KEY = "mg_auth_token";
const USER_KEY = "mg_auth_user";
const SNAPSHOT_PREFIX = "mg_snapshot_";

export async function loadSession(): Promise<{ token: string; user: AuthUser } | null> {
  try {
    const [token, userRaw] = await Promise.all([
      AsyncStorage.getItem(TOKEN_KEY),
      AsyncStorage.getItem(USER_KEY),
    ]);
    if (!token || !userRaw) return null;
    return { token, user: JSON.parse(userRaw) as AuthUser };
  } catch {
    return null;
  }
}

export async function saveSession(token: string, user: AuthUser): Promise<void> {
  try {
    await AsyncStorage.setItem(TOKEN_KEY, token);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Session stays in memory for this run even if disk storage fails.
  }
}

export async function clearSession(): Promise<void> {
  try {
    await AsyncStorage.removeItem(TOKEN_KEY);
    await AsyncStorage.removeItem(USER_KEY);
    const keys = await AsyncStorage.getAllKeys();
    const userKeys = keys.filter(
      (key) =>
        key.startsWith(SNAPSHOT_PREFIX) || SERVER_CACHE_KEYS.includes(key),
    );
    for (const key of userKeys) {
      await AsyncStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors on logout.
  }
}

/** Last successful server response, used when the device is offline. */
export async function saveSnapshot(key: string, data: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(SNAPSHOT_PREFIX + key, JSON.stringify(data));
  } catch {
    // Offline cache is best-effort only.
  }
}

export async function loadSnapshot<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(SNAPSHOT_PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
