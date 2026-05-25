# System Architecture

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