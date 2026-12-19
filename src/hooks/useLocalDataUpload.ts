import { useEffect, useRef } from "react";
import { Alert } from "react-native";
import { ApiError } from "../services/api";
import { hasLocalDataToUpload, uploadLocalData } from "../services/migration";
import { useAppStore } from "../store/useAppStore";
import { useAuthStore } from "../store/useAuthStore";
import { confirm } from "../utils/confirm";

/** Offers a one-time upload of meter data that was saved on the phone before accounts existed. */
export function useLocalDataUpload(): void {
  const token = useAuthStore((s) => s.token);
  const refresh = useAppStore((s) => s.refresh);
  const running = useRef(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    (async () => {
      if (running.current) return;
      const hasLocal = await hasLocalDataToUpload();
      if (!hasLocal || cancelled) return;

      running.current = true;
      try {
        const ok = await confirm(
          "Upload phone data",
          "Meters and readings saved on this phone are not linked to an account yet. Upload them to your account now?",
          { confirmText: "Upload", destructive: false },
        );
        if (!ok || cancelled) return;

        try {
          await uploadLocalData(token);
          await refresh(token);
        } catch (err) {
          const detail =
            err instanceof ApiError
              ? err.message
              : "Could not upload phone data.";
          Alert.alert(
            "Upload failed",
            `${detail} The remaining data is still on this phone and you will be asked again next time.`,
          );
        }
      } finally {
        running.current = false;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, refresh]);
}
