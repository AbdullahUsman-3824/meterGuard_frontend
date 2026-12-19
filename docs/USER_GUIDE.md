# MeterGuard User Guide

## What the app does

MeterGuard helps you record your monthly electricity bills and understand your
usage:

- **Forecast** — predicts next month's units and what the bill will cost.
- **Alerts** — points out months whose usage is statistically unusual.
- **Meter tracker** — log meter readings during a billing cycle (Dashboard,
  Meters, Analytics tabs). Meters and readings are saved to your account on
  the server.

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

Each month can only be recorded once per account, and a billing month cannot
be in the future.

## Editing and deleting bills

- **Edit**: Bills tab → find the bill → **Edit**. Change the month, units, or
  amount paid and tap **Save Changes**. Leave the amount blank to clear it.
  Editing works for confirmed bills too.
- **Delete**: Bills tab → find the bill → **Delete**. The app asks you to
  confirm first; deleting cannot be undone.

After an edit or delete the bill history and forecast refresh automatically,
and alerts update the next time you open the Alerts tab.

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

- Alerts need at least **8 recorded months** (before that the tab says
  "Add more bills to get alerts" and shows how many months you have).
- The **Alerts** tab lists flagged months with the units and a short
  explanation (e.g. "X% above the 3-month average").
- If you know why usage was high (guests, new appliance, AC), tap
  **Mark explained**. Tap again to undo.
- Alerts flag unusual patterns only — they are not proof of a fault, meter
  issue, or tampering.

## Meters and readings

Meters and readings are stored on your account, so they follow you to any
device you log in on. Adding, editing, and deleting them needs a connection.

- **Meters tab** → **+ Add Meter** saves the meter first, then its opening
  reading (the number on your latest bill). If the opening reading is
  rejected, the meter stays saved and the screen asks you to fix the reading
  and press **Retry Save Meter** — the meter is not created twice.
- **Dashboard** → **Add Reading** logs a new meter reading. The server rejects
  a reading that is lower than an earlier reading, higher than a later one, or
  dated in the future; the reason is shown under the reading field.
- Readings cannot be edited — delete the wrong one in **View reading history**
  and add it again.
- Deleting a meter also deletes all of its readings. Both actions ask for
  confirmation first.

## Uploading old phone data

If an older version of the app saved meters and readings only on this phone,
the app asks once after login whether to upload them to your account. It
uploads them oldest to newest and remembers what already went through, so a
failed upload can be retried safely. The phone copy is kept until the whole
upload succeeds.

## Offline use

If your phone loses connection, the app shows the last data it downloaded with
an offline note. Changes (bills, meters, readings) need a connection. Signing
out clears the saved copy on the phone so another account never sees it.

## Signing out

Bills tab → **Sign Out**. Your data stays on the server and is there when you
log back in. If your login expires, the app returns you to the login screen.

## Error messages you may see

| Message | Meaning |
|---|---|
| Cannot reach the MeterGuard service | No internet, server asleep, or wrong server URL |
| You already recorded a bill for that month | Duplicate month — edit the existing bill or change the month |
| Billing month cannot be in the future | Pick the current month or an earlier one |
| You already have a meter with number ... | Meter numbers must be unique per account |
| New reading cannot be lower/higher than ... | Readings must increase over time — check the value and date |
| Reading date cannot be in the future | Pick today or an earlier date |
| Not enough months yet | Add more monthly bills to unlock the forecast / alerts |
| Invalid email or password | Check your login details |
| Email is already registered | Try logging in instead |
