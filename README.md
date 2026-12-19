# MeterGuard — Electricity Bill Predictor & Usage Anomaly Detector

MeterGuard is a React Native (Expo) mobile app backed by a cloud FastAPI service
and a Continuous ML pipeline. Users record their monthly electricity bills; the
service predicts next month's consumption with a Random Forest, estimates the
bill with a slab tariff calculator, and flags statistically unusual months with
an Isolation Forest.

The original meter/reading tracker (Dashboard, Meters, Analytics tabs) is still
part of the app. Its meters and readings are now saved to the backend account
as well; the last downloaded copy is cached on the phone for offline viewing.

---

## Features

- **Accounts** — register / login with email and password (JWT, PBKDF2-hashed passwords).
- **Monthly bills** — add the month, units consumed and optional amount paid;
  edit or delete any bill (with confirmation); confirm the actual bill later so
  the forecast error is recorded as training feedback.
- **Meters & readings** — meters and readings are stored on the account via the
  backend (add / edit / delete, with server-side reading checks). Data saved on
  the phone by older app versions is offered for a one-time upload after login.
- **Next-month forecast** — Random Forest regression on lag, moving-average,
  seasonal and trend features; shows predicted units, slab-tariff bill estimate,
  comparison with the same month last year, and the model version.
- **Usage anomaly alerts** — Isolation Forest flags unusual months (per-user
  model once 8+ months exist, global model before that); alerts can be marked
  explained / unexplained.
- **Offline-friendly mobile UI** — the last successful forecast, bills, alerts,
  meters and readings are cached on device and shown when the network is
  unavailable. Signing out (or an expired token) clears the cached account data.
- **Continuous ML** — GitHub Actions retrains on a schedule, applies a promotion
  gate and publishes only improved models (in the backend repo).

## Connected Repositories

| Repo | Contents | Local folder |
|---|---|---|
| [AbdullahUsman-3824/MeterGuard](https://github.com/AbdullahUsman-3824/MeterGuard) (this repo) | Expo mobile app, mobile CI | `MeterGuard/` |
| [FakharCh24/meterguard_backend](https://github.com/FakharCh24/meterguard_backend) | FastAPI backend, ML pipeline, artifacts, backend CI/CML/deploy workflows | `meterguard_backend/` (sibling folder) |

The app talks to the backend only over HTTPS through `EXPO_PUBLIC_API_URL`
(see `.env.example`); the two repos are deployed independently.

---

## Repository Layout

```
MeterGuard/
├── app/                      Expo Router screens
│   ├── (auth)/login.tsx      Login screen
│   ├── (auth)/register.tsx   Registration screen
│   ├── (tabs)/index.tsx      Dashboard (meter tracking + forecast card)
│   ├── (tabs)/bills.tsx      Bills + forecast + sign out
│   ├── (tabs)/alerts.tsx     Anomaly alerts
│   ├── (tabs)/meters.tsx     Meters (synced to account)
│   ├── (tabs)/analytics.tsx  Analytics
│   ├── bills/add.tsx         Add monthly bill (modal)
│   ├── bills/[id]/edit.tsx   Edit bill (modal)
│   ├── bills/[id]/actual.tsx Confirm actual bill (modal)
│   ├── meters/add.tsx        Add meter + opening reading (modal)
│   ├── meters/[id]/edit.tsx  Edit meter (modal)
│   ├── meters/[id]/readings.tsx Reading history
│   └── readings/add.tsx      Add reading (modal)
├── src/
│   ├── components/ml/PredictionCard.tsx
│   ├── components/ui/        Buttons, inputs, cards, empty states
│   ├── hooks/useRemoteData.ts  Server data hooks + offline snapshot cache
│   ├── hooks/useLocalDataUpload.ts  One-time upload prompt for phone data
│   ├── services/api.ts       Typed API client (Bearer auth, timeout, ApiError)
│   ├── services/authStorage.ts Session + snapshot persistence
│   ├── services/storage.ts   Legacy phone data, server cache, upload progress
│   ├── services/migration.ts Upload of legacy phone meters/readings
│   ├── store/useAuthStore.ts Auth state (Zustand)
│   ├── store/useAppStore.ts  Meters/readings state (server-backed + cache)
│   ├── utils/                format.ts, calculations.ts, confirm.ts, billForm.ts
│   └── theme/                Colors, spacing, typography
├── .github/workflows/        mobile-ci.yml (type-check, lint, Jest)
└── docs/                     TEST_PLAN.md, USER_GUIDE.md, DEMO_SCRIPT.md, DEPLOYMENT.md
```

---

## Tech Stack (free tier only)

| Layer | Choice | Cost |
|---|---|---|
| Mobile app | React Native + Expo SDK 54 (Expo Router, Zustand, react-hook-form + zod) | $0 |
| Backend API | Python 3.12, FastAPI, SQLAlchemy 2, Uvicorn (Docker) | $0 |
| Database | PostgreSQL (Supabase or Neon free tier); SQLite for local dev/tests | $0 |
| ML | scikit-learn RandomForestRegressor + IsolationForest, joblib | $0 |
| Model hosting | Hugging Face Spaces (Docker SDK, port 7860) | $0 |
| Image registry | GitHub Container Registry (GHCR) | $0 |
| CI/CD + CML | GitHub Actions (CI, scheduled retraining, deploy) | $0 |
| Uptime | UptimeRobot HTTP monitor on `/health` (also keeps the Space awake) | $0 |

---

## Quick Start (Local)

### 1. Backend (separate repo, clone as a sibling folder)

```bash
git clone https://github.com/FakharCh24/meterguard_backend.git
cd meterguard_backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt

# Train the initial models (writes artifacts/)
python -m ml.train

# Run the API on http://localhost:8000
uvicorn app.main:app --reload --port 8000
```

- Interactive API docs: http://localhost:8000/docs
- Health check: http://localhost:8000/health
- Without `DATABASE_URL` a local SQLite file (`meterguard.db`) is used.

### 2. Mobile app

```bash
# from the MeterGuard/ folder
npm install
```

Create a `.env` file pointing to the backend:

```bash
# Android emulator (host machine loopback)
EXPO_PUBLIC_API_URL=http://10.0.2.2:8000
# iOS simulator / web
# EXPO_PUBLIC_API_URL=http://localhost:8000
```

```bash
npx expo start
```

### 3. Tests

```bash
# Backend (pytest) — from the meterguard_backend repo
python -m pytest -q

# Mobile (type-check, lint, 36 Jest tests) — from this repo
npx tsc --noEmit
npm run lint
npm test
```

---

## API Overview

Base path: `/api/v1` (except health). Authenticated routes need `Authorization: Bearer <token>`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/register` | — | Create account (`email`, `password`, `name`, `household_size`) → token |
| POST | `/auth/login` | — | Login → token + user |
| GET | `/auth/me` | ✓ | Current user |
| POST | `/bills` | ✓ | Add monthly bill (`billing_month` YYYY-MM, `units`, optional `amount_paid`) |
| GET | `/bills` | ✓ | List own bills, newest first |
| PATCH | `/bills/{id}` | ✓ | Edit billing month, units or amount paid (`amount_paid: null` clears it) |
| DELETE | `/bills/{id}` | ✓ | Delete a bill (204) |
| POST | `/bills/{id}/actual` | ✓ | Confirm actual units/amount; records prediction feedback |
| GET/POST | `/meters` | ✓ | List / create meters (`name`, `meter_number`, `safe_limit`, `billing_cycle_start_day`) |
| GET/PATCH/DELETE | `/meters/{id}` | ✓ | Read / edit / delete a meter (delete also removes its readings) |
| GET/POST | `/meters/{id}/readings` | ✓ | List / add readings (`reading`, `recorded_at`) |
| DELETE | `/meters/{id}/readings/{reading_id}` | ✓ | Delete a reading (no edit API — delete and re-add) |
| GET | `/predictions/next-month` | ✓ | Forecast + slab-tariff bill estimate (needs 6+ months) |
| GET | `/anomalies` | ✓ | Anomaly alerts for the user |
| PATCH | `/anomalies/{id}` | ✓ | Mark alert `explained` / `unexplained` |
| GET | `/model-info` | — | Deployed model versions and metrics |
| GET | `/health` | — | Service, database and model status |

Structured error codes: `validation_error`, `email_taken`, `invalid_credentials`,
`unauthenticated`, `invalid_token`, `duplicate_month`, `future_month`,
`bill_not_found`, `duplicate_meter_number`, `reading_decreased`,
`reading_exceeds_later`, `reading_in_future`, `insufficient_history`,
`model_unavailable`.

Example:

```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","password":"demo123","name":"Demo","household_size":4}'
```

---

## ML Pipeline & Continuous ML

**Prediction (Random Forest).** Features: `lag_1..3`, moving averages `ma_3/6/12`,
month-of-year `sin/cos`, `trend_months`, `household_size`. Evaluation uses a
chronological 80/20 split and compares against a persistence baseline (last
month's units).

**Anomaly detection (Isolation Forest).** Features: units, deviation from the
3-month rolling average (absolute and ratio), seasonal residual ratio, z-score,
month `sin/cos`. At inference the API trains a small per-user model once a user
has 8+ months, otherwise uses the global model trained by the pipeline.

**Current baseline report** (`artifacts/last_report.json` in the backend repo):

| Metric | Value |
|---|---|
| Consumption RF MAE / RMSE / MAPE | 15.59 units / 20.164 / 6.18% |
| Persistence baseline MAE / RMSE | 26.489 / 32.836 |
| Anomaly precision / recall / F1 | 0.333 / 0.833 / 0.476 |

**Promotion gate.** A candidate replaces the deployed model only if it beats the
persistence baseline, improves validation MAE by more than 1%, does not worsen
RMSE, and anomaly F1 is at least as good as the deployed model. Version numbers
bump minor on promotion (`1.0.0 → 1.1.0`) and are stored in `metadata.json`
together with artifact SHA-256 checksums (verified on load).

**Continuous ML workflow** (`cml.yml` in the backend repo): runs weekly
(Monday 03:00 UTC) and on manual dispatch (`force` input available for demos).
It trains on synthetic data plus real user bills exported from `DATABASE_URL`
when that secret is set, prints the report to the Actions summary, uploads the
report as an artifact, and commits promoted artifacts back to the branch. The
deploy workflow then ships the new model.

---

## Deployment

Full step-by-step instructions are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
In short:

1. Create a free PostgreSQL database (Supabase or Neon) → `DATABASE_URL`.
2. Create a Hugging Face account + write token (`HF_TOKEN`) and a Docker Space
   (`HF_SPACE_ID`, e.g. `yourname/meterguard-api`).
3. In the **backend repo** (`FakharCh24/meterguard_backend`) add secrets:
   `HF_TOKEN`, `HF_SPACE_ID`, `DATABASE_URL`, `JWT_SECRET`.
4. Push to the backend repo's default branch (`main`): its `deploy.yml` builds
   the Docker image, pushes it to GHCR, uploads the backend to the Space, sets
   its secrets and smoke-tests `https://<space>.hf.space/health`.
5. Point this app's `EXPO_PUBLIC_API_URL` (in `.env`) at the Space URL.
6. Add a UptimeRobot HTTP(s) monitor on `https://<space>.hf.space/health`
   (5-minute interval).

**Rollback.** Every image is tagged with its commit SHA in GHCR, and the Space
keeps its own revision history (Settings → Files/Commits) — restore a previous
revision there, or revert the promotion commit on the branch and let
`deploy.yml` redeploy.

---

## Team & Work Division

| Role | Member | Responsibility |
|---|---|---|
| Cloud / DevOps | M. Abdullah Usman | GitHub Actions (CI, CML, deploy), Docker, Spaces/GHCR, uptime monitoring |
| Backend | M. Fakhir Ashraf | FastAPI endpoints, auth, database models, tariff service |
| ML Engineer | Sundas Razzaq | Feature engineering, Random Forest / Isolation Forest training, promotion gate |
| Mobile Engineer | Shahryar Ahmad Adil | Expo app screens, API client, auth flow, forecast and alerts UI |
| QA & Documentation | Talha Inam Ullah | Test plan, automated tests, user guide, demo script, README |

More docs: [backend README](https://github.com/FakharCh24/meterguard_backend#readme),
[docs/TEST_PLAN.md](docs/TEST_PLAN.md), [docs/USER_GUIDE.md](docs/USER_GUIDE.md),
[docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md), [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Data & Disclaimer

The bundled training CSV is synthetic household data generated by
`ml/generate_data.py` in the backend repo. The tariff in `tariff.json` there is
an example slab structure, not a real utility company's tariff. Anomaly alerts
flag statistically unusual consumption and are **not** proof of a fault, meter
issue or tampering.
