export type Meter = {
  id: string;
  name: string;
  meterNumber?: string;
  safeLimit: number;
  billingCycleStartDate: string; // Day of month as string (1-31)
  createdAt: string;
  updatedAt: string;
};

export type Reading = {
  id: string;
  meterId: string;
  reading: number;
  recordedAt: string; // ISO date string
  createdAt: string;
};
