# Test Plan

Scope: MeterGuard cloud backend (FastAPI), ML pipeline, mobile app logic, and
CI/CD workflows.

## 1. Automated Tests

### Backend — `tests/` in `FakharCh24/meterguard_backend` (pytest, 15 tests)

| File | Test | What it verifies |
|---|---|---|
| `test_auth.py` | `test_register_login_and_me` | Registration, duplicate email 409, login, wrong password 401, `/auth/me` with token |
| `test_auth.py` | `test_validation_errors` | Short password / bad email → 422 `validation_error` with field details |
| `test_bills.py` | `test_create_list_and_duplicate_bill` | Create bill, list newest-first, duplicate month → 409 `duplicate_month` |
| `test_bills.py` | `test_bill_validation` | Invalid month format, negative units → 422 |
| `test_bills.py` | `test_bills_are_isolated_between_users` | User A cannot see user B's bills |
| `test_tariff.py` | slab calculations | 0 units → fixed charge only; 150 → 4150; 350 slabs sum correctly |
| `test_ml.py` | `test_next_month_prediction_requires_enough_history` | <6 months → 422 `insufficient_history` |
| `test_ml.py` | `test_prediction_bill_and_feedback_loop` | 12 bills → forecast for next month with bill estimate; confirming actual stores `prediction_error` |
| `test_ml.py` | `test_anomalies_detect_injected_spike` | Injected 1200-unit spike is flagged; toggling status persists after re-run |
| `test_ml.py` | `test_health_and_model_info` | `/health` ok, `/model-info` exposes versions |
| `test_ml.py` | auth required | Protected routes return 401 without token |
| `test_ml.py` / `test_tariff.py` | feature helpers | `fill_month_series` interpolation, `next_month` year rollover |

Run (from the meterguard_backend repo):

```bash
python -m pytest -q
```

### Mobile — Jest (`jest-expo`, 36 tests)

| File | Coverage |
|---|---|
| `src/utils/__tests__/format.test.ts` | Month label formatting, `currentMonth`, `isValidMonth`, `isFutureMonth`, number/money formatting |
| `src/services/__tests__/api.test.ts` | `toApiError` shapes, `mapApiMeter`/`mapApiReading`, `isSessionExpiredError`, bill PATCH/DELETE, meter and reading API calls, 401 expiry logging out vs wrong-password not logging out |
| `src/utils/__tests__/calculations.test.ts` | Consumed units, remaining units, daily average, progress percent/status |

Run:

```bash
npx tsc --noEmit
npm run lint
npm test
```

### ML pipeline checks (manual / CI, in meterguard_backend)

```bash
python -m ml.train
```

Expected: `Promotion decision: **promoted** (initial model...)` on clean
artifacts, validation MAE well below the persistence baseline (15.6 vs 26.5),
artifact files written and checksums in `metadata.json` match the joblib files.
Running it twice in a row without data changes → second run is **rejected**
(gate prevents churn).

## 2. Manual Test Cases (mobile + cloud)

| # | Scenario | Steps | Expected |
|---|---|---|---|
| M1 | Register | Open app → Create account → fill name, email, password, household size | Lands on Dashboard tabs, greeting shows name |
| M2 | Login validation | Login with empty/short fields | Inline zod messages, no request sent |
| M3 | Wrong password | Valid email, wrong password | "Invalid email or password" style message from server |
| M4 | Add bill | Bills tab → Add Monthly Bill → 2025-01, 220 units | Bill appears in history; forecast card shows "need more months" state |
| M5 | Duplicate month | Add bill for 2025-01 again | "You already recorded a bill for that month." |
| M6 | Forecast unlocks | Add 6+ consecutive months | Forecast card shows predicted units, estimated bill, last-year comparison note, model version |
| M7 | Confirm actual | Bill row → Confirm actual → change units | Success screen shows difference vs forecast; bill labeled "Actual confirmed" |
| M8 | Anomaly | Add a month with very high units (e.g. 5x normal) among 8+ months | Alerts tab shows ANOMALY card with explanation |
| M9 | Toggle alert | Tap "Mark explained" | Badge changes to EXPLAINED; pull-to-refresh keeps status |
| M10 | User isolation | Log out, register a second account | Second account sees no bills/forecast/alerts from the first |
| M11 | Offline cache | Load bills/forecast online, enable airplane mode, reopen tab | Last snapshot shown with offline note; no crash |
| M12 | Meter tracker synced | Add/edit/delete a meter and a reading online; reopen the app | Changes are on the server and still shown after restart; offline shows last saved meters/readings with a note |
| M13 | Sign out | Bills tab → Sign Out | Returns to login screen; reopening app stays logged out |
| M14 | Health | Open `https://<space>.hf.space/health` | `status: ok`, database ok, both models loaded |
| M15 | CI | Open a PR touching `MeterGuard/src/` and one touching `meterguard_backend/` | Mobile CI and Backend CI jobs pass |
| M16 | Edit bill | Bills tab → Edit a bill → change units/amount → Save Changes | Bill row and forecast refresh; blank amount clears `amount_paid`; editing a confirmed bill works |
| M17 | Delete bill | Bills tab → Delete → confirm | Bill disappears, forecast refreshes, cancel keeps the bill |
| M18 | Bill validation | Add a bill with next year's month; edit a bill to an existing month | Inline "Billing month cannot be in the future"; edit shows "You already recorded a bill for that month." |
| M19 | Expired token | Change the saved token to an invalid one, then open a tab | App logs out and returns to the login screen (wrong password at login does not trigger this) |
| M20 | Sign-out cache clear | Log in as A, load bills, sign out, log in as B offline | B never sees A's cached bills/forecast/anomalies/meters |
| M21 | Opening reading retry | Add a meter with a future-dated opening reading | Meter is saved once; screen shows the reading error; fixing the date and pressing Retry saves the reading without a duplicate meter |
| M22 | Reading rules | Add a reading lower than the last one / future dated | Server message shown under the Meter Reading field |
| M23 | Alerts history hint | New account with fewer than 8 bills | Alerts tab shows "Add more bills to get alerts" |
| M24 | Upload phone data | Device with legacy `mg_meters`/`mg_readings` data logs in | App asks before uploading; meters then readings upload oldest→newest; a failed upload can be retried without duplicates; phone copy removed only after full success |

## 3. Non-functional Checks

- **Security:** passwords stored as PBKDF2-SHA256 hashes; JWT HS256 with
  configurable secret; all bill/prediction/anomaly queries scoped to the
  authenticated user; model artifacts verified by SHA-256 before loading;
  errors return structured messages without stack traces.
- **Reliability:** `/health` reports `degraded` if database or artifacts are
  missing; UptimeRobot monitors `/health`.
- **Performance:** forecast request is a single feature build + one tree
  ensemble predict (<100 ms typical); anomaly check trains a small per-user
  Isolation Forest at request time only when the user has 8+ months.
- **Reproducibility:** synthetic data generation is seeded (`--seed 42`);
  training and inference share `app/services/features.py` in the backend repo.

## 4. Exit Criteria

- All backend pytest tests pass.
- `npx tsc --noEmit`, `npm run lint`, and all 36 Jest tests pass.
- Manual cases M1–M24 pass against the deployed Space and Expo build.
- CI workflows green on the default branch.
