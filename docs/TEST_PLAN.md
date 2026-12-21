# Test Plan

Scope: MeterGuard cloud backend (FastAPI), ML pipeline, mobile app logic, and
CI/CD workflows.

## 1. Automated Tests

### Backend — `tests/` in `FakharCh24/meterguard_backend` (pytest, 45 tests)

| File | Test | What it verifies |
|---|---|---|
| `test_auth.py` (8) | `test_register_login_and_me`, `test_me_requires_token`, `test_register_validation`, `test_register_rejects_blank_name_bad_email_and_blank_password` | Registration, duplicate email 409, login, wrong password 401, `/auth/me` with token, auth required, validation rules |
| `test_auth.py` | `test_update_profile` | `PATCH /auth/me` updates name / household size and rejects invalid values |
| `test_auth.py` | `test_change_password_replaces_old_tokens` | Changing the password returns a new token and invalidates old tokens |
| `test_auth.py` | `test_delete_account_removes_its_data_only` | `DELETE /auth/me` with password removes the user's bills, meters, readings and alerts, not another user's |
| `test_auth.py` | `test_login_is_limited_after_repeated_wrong_passwords` | 429 `too_many_attempts` after 5 wrong passwords, with retry time |
| `test_bills.py` (10) | `test_create_list_and_duplicate_bill`, `test_bill_validation`, `test_bills_are_isolated_between_users` | Create bill, list newest-first, duplicate month → 409 `duplicate_month`, validation and isolation |
| `test_bills.py` | `test_update_and_delete_bill`, `test_future_month_is_rejected`, `test_other_users_cannot_change_a_bill`, `test_edits_and_deletes_keep_forecast_feedback_in_step`, `test_very_old_month_is_rejected`, `test_ids_too_large_to_exist_are_not_found` | Edit/delete, future or pre-2000 months → 422, ownership, forecast feedback sync |
| `test_bills.py` | `test_calculate_bill_for_any_units` | `GET /bills/calculate?units=` returns energy charge, fixed charge, breakdown and total without saving |
| `test_meters.py` (7) | `test_meter_crud`, `test_meter_validation_and_duplicates`, `test_readings_flow_and_ordering`, `test_deleting_meter_removes_its_readings`, `test_meters_are_isolated_between_users`, `test_meter_routes_require_auth` | Meter and reading CRUD, validation, isolation and auth |
| `test_meters.py` | `test_update_reading` | `PATCH` reading edits value/date and applies the same ordering/future rules |
| `test_tariff.py` (3) | `test_bill_uses_incremental_slabs_and_fixed_charge`, `test_zero_units_only_pays_fixed_charge`, `test_units_above_last_slab` | Slab calculations: 0 units → fixed charge only; 150 → 4150; 350 and above-last-slab sums |
| `test_ml.py` (11) | `test_next_month_prediction_requires_enough_history`, `test_prediction_bill_and_feedback_loop`, `test_anomalies_detect_injected_spike`, `test_health_and_model_info`, `test_ml_endpoints_require_auth`, `test_fill_month_series_interpolates_gaps_and_next_month` | Forecast threshold, feedback loop, anomaly detection/status toggle, health/model-info, auth, feature helpers |
| `test_ml.py` | `test_prediction_history_pairs_actual_with_predicted`, `test_past_anomalies_stay_in_history`, `test_history_backfills_past_months_from_earlier_bills_only`, `test_history_does_not_backfill_after_a_gap`, `test_months_without_a_bill_never_raise_alerts` | Forecast vs actual history, resolved alerts kept with `resolved_at`, backfilled months flagged and not saved |
| `test_architecture.py` (6) | module/layer dependency rules | Modules only use allowed modules, no cross-module queries, training scripts still import |

Run (from the meterguard_backend repo):

```bash
python -m pytest -q
```

### Mobile — Jest (`jest-expo`, 66 tests)

| File | Coverage |
|---|---|
| `src/utils/__tests__/format.test.ts` | Month label formatting, `currentMonth`, `isValidMonth`, `isFutureMonth`, `isMonthTooOld` / `OLDEST_BILL_MONTH`, number/money formatting |
| `src/services/__tests__/api.test.ts` | `toApiError` shapes, `mapApiMeter`/`mapApiReading`, `isSessionExpiredError`, bill PATCH/DELETE/calculate, meter and reading API calls (add/update rules), account calls (`PATCH /auth/me`, change password, delete account), forecast/anomaly history, 401 expiry logging out vs wrong password / 403 / 429 not logging out |
| `src/utils/__tests__/billForm.test.ts` | Bill form schema (old/future/malformed months), `billErrorMessage` codes (`duplicate_month`, `future_month`, `month_too_old`), reading form schema |
| `src/utils/__tests__/calculations.test.ts` | Consumed units, remaining units, daily average, progress percent/status, billing cycle start/end/length (including day-31 clamping and days remaining) |
| `src/utils/__tests__/meterForm.test.ts` | Meter details schema (billing cycle day 1–31, clearer error for 99, rejects 0/empty/decimals/text), numeric input sanitizers for cycle day and household size |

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
| M13 | Sign out | Header account icon → Account → Sign Out | Returns to login screen; reopening app stays logged out |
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
| M25 | Edit profile | Header account icon → Account → change name / household size → Save Profile | Confirmation "Profile saved.", greeting uses the new name, values stay after reopening |
| M26 | Change password | Account → enter current password, new password twice → Change Password | "Password changed. Other devices were signed out."; old token/device is logged out; wrong current password shows error under the field |
| M27 | Delete account | Account → enter password → Delete Account → confirm | Returns to login; logging in again fails; another account's data is untouched |
| M28 | Login lockout | Enter a wrong password 5 times | Server message "Too many wrong passwords. Try again in N minutes." (app does not crash or clear anything) |
| M29 | Bill calculator | Bills tab → Bill Calculator → enter 250 → Calculate Bill | Shows estimated bill, energy charge, fixed charge and slab breakdown; nothing appears in bill history |
| M30 | Edit reading | Meter → View reading history → pencil icon → change value/date → Save Changes | Reading updates in the list; a value lower than the previous or higher than the next reading shows the server message under the field |
| M31 | Forecast history | Analytics tab with 6+ bills | "Forecast vs Actual" card lists months newest-first with actual vs forecast units, difference and bills; past months without a saved forecast show a backfilled note; works even when no meters exist |
| M32 | Past alerts | Alerts tab after a flagged month is edited/deleted so it is no longer unusual | The alert moves to "Past alerts" with its resolved date and no toggle; active alerts stay in the main section |
| M33 | Old bill month | Add or edit a bill with month `1999-12` | Inline "Billing month cannot be before 2000-01" (server code `month_too_old` also mapped) |

## 3. Non-functional Checks

- **Security:** passwords stored as PBKDF2-SHA256 hashes; JWT HS256 with
  configurable secret and a password fingerprint so changing the password
  invalidates old tokens; login and password-check attempts are rate-limited
  (429 `too_many_attempts`); deleting the account or changing the password
  requires the current password; all bill/prediction/anomaly/meter/reading
  queries are scoped to the authenticated user; model artifacts verified by
  SHA-256 before loading; errors return structured messages without stack traces.
- **Reliability:** `/health` reports `degraded` if database or artifacts are
  missing; UptimeRobot monitors `/health`.
- **Performance:** forecast request is a single feature build + one tree
  ensemble predict (<100 ms typical); anomaly check trains a small per-user
  Isolation Forest at request time only when the user has 8+ months.
- **Reproducibility:** synthetic data generation is seeded (`--seed 42`);
  training and inference share `app/services/features.py` in the backend repo.

## 4. Exit Criteria

- All 45 backend pytest tests pass.
- `npx tsc --noEmit`, `npm run lint`, and all 66 Jest tests pass.
- Manual cases M1–M33 pass against the deployed Space and Expo build.
- CI workflows green on the default branch.
