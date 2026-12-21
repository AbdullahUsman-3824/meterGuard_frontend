# System Architecture

> **Cloud ML extension (App DevOps lab):** the app now also talks to a cloud
> FastAPI backend with PostgreSQL, a Random Forest next-month predictor and an
> Isolation Forest anomaly detector. The original offline-first meter/reading
> tracker described below is still present in the mobile app (Dashboard,
> Meters and Analytics tabs) and keeps working without a network connection.
> See the "Cloud ML Extension" section at the end of this document for the
> added components.

## Architecture Type

Offline-first mobile application using local storage.

No backend/server in MVP.

---

# High-Level Architecture

┌─────────────────────┐
│     React Native    │
│        App          │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   Zustand Store     │
│  Global App State   │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│ Local Storage Layer │
│ AsyncStorage/MMKV   │
└─────────────────────┘

---

# App Modules

## 1. Meter Module
Responsible for:
- meter CRUD
- meter configuration
- threshold settings

---

## 2. Reading Module
Responsible for:
- logging readings
- validation
- consumption calculation

---

## 3. Analytics Module
Responsible for:
- charts
- averages
- historical calculations

---

## 4. Settings Module
Responsible for:
- theme
- unit preferences
- app reset

---

# Folder Structure

src/
│
├── components/
│   ├── ui/
│   ├── charts/
│   └── forms/
│
├── screens/
│   ├── dashboard/
│   ├── meters/
│   ├── readings/
│   └── settings/
│
├── store/
│
├── services/
│
├── hooks/
│
├── utils/
│
├── constants/
│
├── theme/
│
├── types/
│
└── navigation/

---

# Data Flow

User Action
    ↓
UI Component
    ↓
Zustand Store Action
    ↓
Business Logic
    ↓
Local Storage Update
    ↓
UI Re-render

---

# Data Schema

## Meter Schema

```ts
type Meter = {
  id: string

  name: string
  meterNumber?: string

  safeLimit: number

  billingCycleStartDate: string

  createdAt: string
  updatedAt: string
}
```

## Reading Schema
```ts
type Reading = {
  id: string

  meterId: string

  reading: number

  recordedAt: string

  createdAt: string
}
```

## Derived Calculations
### Units Consumed
```ts
consumedUnits = latestReading - initialReading
```

### Remaining Safe Units
```ts
remainingUnits = safeLimit - consumedUnits
```

### Daily Average
```ts
dailyAverage = consumedUnits / daysPassed
```

### Storage Keys
```ts
METERS_STORAGE_KEY
READINGS_STORAGE_KEY
SETTINGS_STORAGE_KEY
```

### State Structure
```ts
type AppState = {
  meters: Meter[]

  readings: Reading[]

  selectedMeterId: string | null

  addMeter: () => void
  updateMeter: () => void
  deleteMeter: () => void

  addReading: () => void
}
```
---

# Cloud ML Extension (App DevOps Lab)

## Added Components

- **Mobile app (Expo / React Native)**
  - Auth screens: `app/(auth)/login.tsx`, `app/(auth)/register.tsx`
  - Account screen: `app/account.tsx` (opened from the header account icon:
    edit profile, sign out, change password, delete account with password
    confirmation)
  - Bills tab: `app/(tabs)/bills.tsx`, add form `app/bills/add.tsx`,
    calculator `app/bills/calculate.tsx`,
    edit form `app/bills/[id]/edit.tsx`,
    confirm-actual form `app/bills/[id]/actual.tsx`
  - Alerts tab: `app/(tabs)/alerts.tsx` (active alerts + past/resolved alerts)
  - Analytics tab: `app/(tabs)/analytics.tsx` (forecast-vs-actual history card
    `src/components/ml/PredictionHistoryCard.tsx` plus meter analytics)
  - Forecast card on Dashboard and Bills tab: `src/components/ml/PredictionCard.tsx`
  - Reading edit form: `app/readings/[id]/edit.tsx` (shared schema in
    `src/utils/readingForm.ts`)
  - API client: `src/services/api.ts` (Bearer token, JSON, 12s timeout, `ApiError`,
    meter/reading field mappers, logs out on 401 `invalid_token`/`unauthenticated`
    only — 403/429 password errors leave the session alone)
  - Session storage: `src/services/authStorage.ts` + `src/store/useAuthStore.ts`
    (sign-out clears `mg_snapshot_*` and the server meter/reading cache)
  - Data hooks with offline snapshot fallback: `src/hooks/useRemoteData.ts`
    (`prediction`, `prediction_history`, `bills`, `anomaly_history`)
  - Meters & readings (server-backed): `src/store/useAppStore.ts`,
    `src/services/storage.ts` (server cache + legacy phone data + upload progress),
    `src/services/migration.ts` + `src/hooks/useLocalDataUpload.ts`
- **Backend repo (`FakharCh24/meterguard_backend`, repo root, FastAPI)**
  - Auth: `/api/v1/auth/register`, `/api/v1/auth/login`, `GET/PATCH /api/v1/auth/me`,
    `POST /api/v1/auth/change-password`, `DELETE /api/v1/auth/me`
  - Bills: `POST/GET /api/v1/bills`, `GET /api/v1/bills/calculate`,
    `PATCH/DELETE /api/v1/bills/{id}`, `POST /api/v1/bills/{id}/actual`
  - Meters: `GET/POST /api/v1/meters`, `GET/PATCH/DELETE /api/v1/meters/{id}`
  - Readings: `GET/POST /api/v1/meters/{id}/readings`,
    `PATCH/DELETE /api/v1/meters/{id}/readings/{reading_id}`
  - ML: `GET /api/v1/predictions/next-month`, `GET /api/v1/predictions/history`,
    `GET /api/v1/anomalies`, `GET /api/v1/anomalies/history`,
    `PATCH /api/v1/anomalies/{id}`, `GET /api/v1/model-info`
  - Health: `/health` (database + loaded model status)
  - Shared feature engineering: `app/services/features.py` (used by training and serving)
  - Tariff calculator: `app/services/tariff.py` + `tariff.json`
  - Model loader with SHA-256 artifact verification: `app/services/model_store.py`
- **ML pipeline (`ml/` in the backend repo)**
  - `generate_data.py`: synthetic household monthly consumption generator
  - `train.py`: feature build -> chronological split -> Random Forest +
    Isolation Forest -> metrics -> promotion gate -> artifact + report output
- **DevOps**
  - Mobile repo: `.github/workflows/mobile-ci.yml`: tsc, lint, Jest
  - Backend repo: `backend-ci.yml` (pytest), `cml.yml` (scheduled retrain,
    promotion gate, commits promoted artifacts only), `deploy.yml` (Docker image
    to GHCR + sync to Hugging Face Space; manual dispatch only for now)

## Request Flow (Bills / ML)

User Action
    ↓
Screen (expo-router)
    ↓
`useRemoteData` hook -> `api.ts` (fetch + timeout)
    ↓
FastAPI router -> SQLAlchemy (PostgreSQL / SQLite)
    ↓
Feature engineering -> joblib model (Random Forest / Isolation Forest)
    ↓
JSON response -> offline snapshot cache (`mg_snapshot_*`) -> UI

## Cloud Data Schema (summary)

```text
users(id, email, name, hashed_password, household_size, created_at)
bills(id, user_id, billing_month, units, amount_paid, is_confirmed,
      confirmed_at, created_at)  -- unique(user_id, billing_month)
predictions(id, user_id, target_month, predicted_units, estimated_bill,
            model_version, actual_units, actual_bill, prediction_error,
            actualized_at, created_at) -- unique(user_id, target_month)
anomaly_flags(id, user_id, billing_month, units, anomaly_score, status,
              explanation, model_version, detected_at, resolved_at)
model_versions(id, name, version, metrics_json, created_at)
```

## Deployment Topology

```text
Expo mobile app ──HTTPS──▶ Hugging Face Space (Docker, FastAPI, port 7860)
                                   │
                                   ▼
                          Supabase / Neon PostgreSQL
GitHub Actions ──build──▶ GHCR image (ghcr.io/<owner>/<repo>-backend)
Backend repo Actions ──retrain──▶ commits artifacts/* only (backend restarted to load; deploy.yml is manual)
```
