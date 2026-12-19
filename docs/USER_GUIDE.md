# MeterGuard User Guide

## What the app does

MeterGuard helps you record your monthly electricity bills and understand your
usage:

- **Forecast** — predicts next month's units and what the bill will cost.
- **Alerts** — points out months whose usage is statistically unusual.
- **Meter tracker** — optional offline tools to log meter readings during a
  billing cycle (Dashboard, Meters, Analytics tabs).

Alerts and forecasts are estimates, not official utility statements.

## Getting started

1. Install Expo Go on your phone, or run the app in an emulator (`npx expo start`).
2. Create an account: tap **Create account**, enter your name, email, password
   (at least 6 characters) and household size (number of people).
3. You land on the **Dashboard** tab.

## Adding monthly bills

1. Open the **Bills** tab.
2. Tap **Add Monthly Bill**.
3. Enter the billing month as `YYYY-MM` (e.g. `2026-11`), the units consumed
   from the bill, and optionally the amount paid.
4. Tap **Save Bill**.

Each month can only be recorded once per account. To fix a mistake, use the
**Confirm actual** flow (see below).

## Forecast

- A forecast needs at least **6 recorded months**.
- Open **Bills** (or check the Dashboard) — the forecast card shows:
  - the target month and predicted units,
  - the estimated bill using the example slab tariff (fixed charge + unit slabs),
  - comparison with the same month last year (or your previous month),
  - the model version used.
- Pull down to refresh at any time.

## Confirming the actual bill

After you receive the real bill for a predicted month:

1. Bills tab → find the month → **Confirm actual**.
2. Enter the actual units and amount from the bill → **Confirm Actual Bill**.
3. The app shows how far the forecast was from reality. This difference is
   saved and used when the model is retrained, so the forecast improves.

## Usage alerts

- Alerts need at least **8 recorded months** (before that the tab explains there
  is not enough history).
- The **Alerts** tab lists flagged months with the units and a short
  explanation (e.g. "X% above the 3-month average").
- If you know why usage was high (guests, new appliance, AC), tap
  **Mark explained**. Tap again to undo.
- Alerts flag unusual patterns only — they are not proof of a fault, meter
  issue, or tampering.

## Offline use

If your phone loses connection, the app shows the last data it downloaded with
an offline note. New bills and the forecast need a connection. The original
meter/reading tools (Meters, Analytics) work fully offline.

## Signing out

Bills tab → **Sign Out**. Your data stays on the server and is there when you
log back in.

## Error messages you may see

| Message | Meaning |
|---|---|
| Cannot reach the MeterGuard service | No internet, server asleep, or wrong server URL |
| You already recorded a bill for that month | Duplicate month — edit via Confirm actual or delete not supported yet |
| Not enough months yet | Add more monthly bills to unlock the forecast / alerts |
| Invalid email or password | Check your login details |
| Email is already registered | Try logging in instead |
