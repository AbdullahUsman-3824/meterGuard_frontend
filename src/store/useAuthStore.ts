import { create } from "zustand";
import { setUnauthorizedHandler } from "../services/authEvents";
import {
  clearSession,
  loadSession,
  saveSession,
} from "../services/authStorage";
import type { AuthUser } from "../types";
import { useAppStore } from "./useAppStore";

type AuthState = {
  token: string | null;
  user: AuthUser | null;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setSession: (token: string, user: AuthUser) => Promise<void>;
  logout: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  hydrated: false,

  hydrate: async () => {
    const session = await loadSession();
    set({
      token: session?.token ?? null,
      user: session?.user ?? null,
      hydrated: true,
    });
  },

  setSession: async (token, user) => {
    set({ token, user });
    await saveSession(token, user);
  },

  logout: async () => {
    set({ token: null, user: null });
    useAppStore.getState().reset();
    await clearSession();
  },
}));

// An expired or invalid token in any API call sends the user back to login.
setUnauthorizedHandler(() => {
  void useAuthStore.getState().logout();
});
