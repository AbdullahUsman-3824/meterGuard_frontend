import { ApiError, api } from "./api";
import {
  clearLocalMetersAndReadings,
  clearUploadState,
  loadMeters,
  loadReadings,
  loadUploadState,
  saveUploadState,
} from "./storage";

export async function hasLocalDataToUpload(): Promise<boolean> {
  const meters = await loadMeters();
  return meters.length > 0;
}

/**
 * Uploads meters and readings saved on the phone before accounts existed.
 * Progress is saved after every item so a retry never creates duplicates.
 */
export async function uploadLocalData(token: string): Promise<void> {
  let state = await loadUploadState();
  const localMeters = await loadMeters();
  const localReadings = await loadReadings();
  if (localMeters.length === 0) return;

  const persist = async (next: typeof state) => {
    state = next;
    await saveUploadState(next);
  };

  for (const meter of localMeters) {
    let serverId = state.meterMap[meter.id];

    if (serverId === undefined) {
      try {
        const created = await api.createMeter(token, {
          name: meter.name,
          meter_number: meter.meterNumber ?? null,
          safe_limit: meter.safeLimit,
          billing_cycle_start_day: Number(meter.billingCycleStartDate) || 1,
        });
        serverId = Number(created.id);
      } catch (err) {
        // Recover the server id if an earlier attempt created this meter.
        const isDuplicate =
          err instanceof ApiError && err.code === "duplicate_meter_number";
        if (!isDuplicate || !meter.meterNumber) throw err;
        const existing = await api.listMeters(token);
        const wanted = meter.meterNumber.toLowerCase();
        const match = existing.find(
          (m) => (m.meterNumber ?? "").toLowerCase() === wanted,
        );
        if (!match) throw err;
        serverId = Number(match.id);
      }
      await persist({
        ...state,
        meterMap: { ...state.meterMap, [meter.id]: serverId },
      });
    }

    const meterReadings = localReadings
      .filter((r) => r.meterId === meter.id)
      .sort(
        (a, b) =>
          new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime(),
      );

    for (const reading of meterReadings) {
      if (state.uploadedReadingIds.includes(reading.id)) continue;
      await api.createReading(token, serverId, {
        reading: reading.reading,
        recorded_at: reading.recordedAt,
      });
      await persist({
        ...state,
        uploadedReadingIds: [...state.uploadedReadingIds, reading.id],
      });
    }
  }

  await clearLocalMetersAndReadings();
  await clearUploadState();
}
