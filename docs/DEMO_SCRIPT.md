# Demo Script (5–7 minutes)

For the lab presentation of **Electricity Bill Predictor & Usage Anomaly
Detector**. Each team member covers their area.

## 0. One-slide overview (30s) — Cloud/DevOps

Show the README architecture and work division: Expo app → FastAPI on Hugging
Face Spaces → PostgreSQL (Supabase/Neon); models trained by a scheduled GitHub
Actions workflow.

## 1. Live app walkthrough (3 min) — Mobile

1. Open the app (Expo Go or emulator) pointing at the deployed Space.
2. **Register** a new user (`demo+<time>@example.com`) with household size 4.
3. **Bills tab → Add Monthly Bill** — show validation (bad month, non-numeric
   units), then add a real month (e.g. `2025-01`, 220 units) and show the
   duplicate-month error by trying again.
4. Add months until 6 exist → point out the **forecast card** appears with
   predicted units, slab bill estimate, last-year note and model version.
5. Add two more normal months and one clearly high month (e.g. 1200 units) →
   open **Alerts tab** → show the flagged month and its explanation → tap
   **Mark explained** → badge changes.
6. Tap **Confirm actual** on a predicted month → change units slightly →
   success screen shows the forecast error that is fed back for retraining.
7. Open **Analytics** → show the **Forecast vs Actual** card (actual vs
   predicted units, difference, bills, backfilled note).
8. Quick extras if time allows: **Bills tab → Bill Calculator** (250 units →
   slab breakdown, nothing saved); **View reading history → pencil icon** to
   fix a reading; **header account icon → Account** to show profile edit /
   sign out / change password / delete account.
9. Optional: enable airplane mode and reopen a tab to show the offline snapshot.

## 2. Backend API (1 min) — Backend

- Open `https://<space>.hf.space/docs`.
- Show `GET /health` (status ok, database ok, models loaded) and
  `GET /api/v1/model-info` (model versions + metrics).
- Show `POST /api/v1/auth/login` returning a Bearer token, and explain that
  every bill/forecast/anomaly route is scoped to that token's user.
- Mention structured error codes (`insufficient_history`, `duplicate_month`, ...).

## 3. ML pipeline + CML (1.5 min) — ML Engineer

- Open `ml/train.py` in the backend repo (`FakharCh24/meterguard_backend`) briefly: chronological split, Random Forest with
  lag/moving-average/seasonal features, Isolation Forest with rolling-baseline
  features.
- Show `artifacts/last_report.json` in the backend repo: MAE 15.6 vs persistence baseline
  26.5; anomaly recall 0.83.
- Explain the **promotion gate** (beat baseline, >1% MAE improvement, no RMSE
  worsening, F1 not worse).
- Go to the backend repo on GitHub → Actions → **Continuous ML Pipeline** → show a run's summary
  (table of metrics + promoted/rejected decision) and explain that the
  scheduled Monday run retrains with real bills from the database and commits
  only promoted models (the backend must be pulled/restarted to load a new
  model; it does not auto-deploy).

## 4. DevOps / CI/CD (1 min) — Cloud/DevOps

- Actions tab: show **Backend CI** (pytest) in the backend repo and
  **Mobile CI** (tsc, lint, Jest) in the MeterGuard repo green.
- Show **Deploy Backend** (backend repo, run manually from the Actions tab):
  Docker build → GHCR image (sha tag + latest) → push to Hugging Face Space →
  health smoke test. Cloud deployment is switched off for now, so it only runs
  by hand (or run the backend locally).
- Show UptimeRobot monitor on `/health` and mention the rollback path (Space
  revision history / revert commit).
- Mention free-tier cost: $0.

## 5. QA & close (30s) — QA & Documentation

- Point to `docs/TEST_PLAN.md` in MeterGuard: 45 pytest (backend repo) + 66 Jest
  tests and the manual test matrix; mention CI runs the automated suites on
  every PR in each repo.
- Close with scope/limits: synthetic training data, example tariff, alerts are
  statistical signals not proof of faults, no production data used.

## Backup / if Wi-Fi fails

Keep screenshots or a screen recording of the live walkthrough plus the
`/health`, `/docs`, and Actions run pages open in tabs beforehand. The local
backend (`uvicorn app.main:app --port 8000`) with `EXPO_PUBLIC_API_URL` set to
`http://10.0.2.2:8000` works fully offline if the venue network is unavailable.
