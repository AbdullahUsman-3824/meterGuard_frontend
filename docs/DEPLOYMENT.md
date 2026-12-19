# Deployment Guide (Free Tier)

This guide takes the two repos from zero to a live backend, running pipelines
and a mobile app pointed at the cloud. Total cost: $0.

- Mobile repo: `AbdullahUsman-3824/meterGuard_frontend` (Expo app, mobile CI)
- Backend repo: `FakharCh24/meterguard_backend` (FastAPI, ML pipeline, backend
  CI, CML and deploy workflows)

## Prerequisites

- Both GitHub repos with Actions enabled.
- Hugging Face account (free) — https://huggingface.co/join
- Supabase or Neon account (free) — https://supabase.com or https://neon.tech
- UptimeRobot account (free) — https://uptimerobot.com

## 1. Create the cloud database

**Supabase**

1. New project → choose a region close to you, set a database password.
2. Project Settings → Database → Connection string → URI (session pooler or
   direct, port 5432/6543). Replace `[YOUR-PASSWORD]` with the password.
3. Use a URL like
   `postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require`.

**Neon** — create a project and copy the connection string
(`postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require`).

The backend creates its tables automatically on startup (`users`, `bills`,
`predictions`, `anomaly_flags`, `model_versions`).

Local smoke test against the cloud DB (optional, from the `meterguard_backend`
repo):

```bash
set DATABASE_URL=postgresql://...
.venv\Scripts\python.exe -c "from app.database import Base, engine; import app.models; Base.metadata.create_all(engine); print('tables ok')"
```

## 2. Create the Hugging Face Space

1. New Space → name e.g. `meterguard-api` → SDK: **Docker** → template: Blank →
   hardware: CPU basic (free) → visibility: Public.
2. Create a **write** access token: Settings → Access Tokens → New token →
   role "Write".
3. Note the Space id: `<username>/meterguard-api`.

The Space's files are managed by the deploy workflow; do not edit them by hand
except for emergency fixes/rollbacks.

## 3. Configure GitHub secrets (backend repo)

Open `FakharCh24/meterguard_backend` → Settings → Secrets and variables →
Actions → New repository secret:

| Secret | Value |
|---|---|
| `HF_TOKEN` | Hugging Face write token |
| `HF_SPACE_ID` | e.g. `yourname/meterguard-api` |
| `DATABASE_URL` | PostgreSQL connection string from step 1 |
| `JWT_SECRET` | long random string (32+ characters) |

The backend repo's default branch is `main`. If branch protection is enabled,
allow GitHub Actions to push there (needed by the CML workflow to publish
promoted models), or run the workflow and merge its commit manually.

The mobile repo (`MeterGuard`) does not need any secrets for CI.

## 4. Deploy

Cloud deployment is switched off for now: nothing starts automatically. Run
**Deploy Backend** by hand from the backend repo's Actions tab (push to `main`
alone will not deploy). The workflow:

1. Builds the backend repo's `Dockerfile` and pushes
   `ghcr.io/<owner>/<repo>-backend:latest` and `:<commit-sha>`.
2. Uploads `app/`, `ml/`, `artifacts/`, `Dockerfile`, `requirements.txt`,
   `tariff.json` and a Space `README.md` (with `sdk: docker`, `app_port: 7860`)
   to the Space.
3. Sets the Space secrets `DATABASE_URL` and `JWT_SECRET`.
4. Polls `https://<owner>-<space>.hf.space/health` for up to ~5 minutes until it
   returns `{"status": "ok", ...}`.

First build takes a few minutes (installing scikit-learn/numpy/pandas wheels and
starting the Space). Check the Space "Logs" tab if the smoke test fails.

Verify manually:

```bash
curl https://yourname-meterguard-api.hf.space/health
curl https://yourname-meterguard-api.hf.space/api/v1/model-info
```

## 5. Point the mobile app at the backend

In the mobile repo (`MeterGuard`), create `.env`:

```bash
EXPO_PUBLIC_API_URL=https://yourname-meterguard-api.hf.space
```

Restart Expo (`npx expo start -c` clears the Metro cache). For local debugging
without the cloud, use `http://10.0.2.2:8000` (Android emulator) or
`http://localhost:8000` (iOS simulator / web) with the backend running locally.

To produce an installable Android build, use EAS Build (`npx eas-cli build -p android`)
or Expo Go for the live demo.

## 6. Uptime monitoring (and keep-awake)

UptimeRobot → Add New Monitor → HTTP(s) → URL
`https://yourname-meterguard-api.hf.space/health`, interval 5 minutes.
Free Hugging Face Spaces sleep after inactivity; the monitor keeps the service
warm and emails you if it goes down.

## 7. Continuous ML in production

- Schedule: every Monday 03:00 UTC, or run **Continuous ML Pipeline** manually
  from the Actions tab of the backend repo.
- The pipeline trains on synthetic base data plus real bills from `DATABASE_URL`
  when the secret is set, applies the promotion gate, and commits promoted
  artifacts (`artifacts/`) back to the branch.
- It does not deploy the new model: pull the branch and restart the backend
  (or run **Deploy Backend** manually from the Actions tab) to use it.
- On a manual run, enable `force` only for a demo of the promotion path.

## Rollback

- **Model / code rollback:** revert the promotion or deploy commit in the
  backend repo on GitHub (`git revert <sha>` and push), then run **Deploy
  Backend** manually from the Actions tab to rebuild and resync the Space.
  Alternatively, in the Space's Files/Commits view, restore a previous
  revision and "Factory rebuild".
- **Image rollback:** every GHCR image is tagged with its commit SHA
  (`ghcr.io/<owner>/<repo>-backend:<sha>`), so a previous image can be pulled
  and run anywhere for comparison.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `/health` returns `degraded` | DB unreachable or missing artifacts | Check Space secrets `DATABASE_URL`; confirm `artifacts/metadata.json` exists in the Space |
| Smoke test times out on first deploy | Space still building | Re-run the deploy workflow after the Space finishes building |
| CML job says `rejected` | Candidate did not beat gate | Expected when data did not change; nothing is overwritten |
| Mobile shows "Cannot reach the MeterGuard service" | Wrong `EXPO_PUBLIC_API_URL`, Space asleep, or phone offline | Check URL, open `/health` in a browser, pull-to-refresh in the app |
| Android emulator cannot reach localhost | Emulator network isolation | Use `http://10.0.2.2:8000` |
