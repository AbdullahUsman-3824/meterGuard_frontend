# AI Development Instructions

This project is a utility-first electricity consumption tracking mobile app.

Before generating code, ALWAYS read:
1. PRD.md
2. ARCHITECTURE.md
3. DESIGN_SYSTEM.md
4. PLAN.md

These files are the source of truth.

---

# Core Rules

- Follow DESIGN_SYSTEM.md strictly
- Do not generate generic startup UI
- Avoid glassmorphism, except the floating tab bar and tab headers (see DESIGN_SYSTEM.md, Floating Bars)
- Avoid random gradients
- Avoid oversized spacing
- Avoid excessive animations

This app should feel:
- practical
- compact
- readable
- utility-focused

---

# Technical Rules

- Use React Native with Expo
- Use TypeScript
- Use Zustand for state management
- Meters and readings are stored on the FastAPI backend (`/api/v1/meters`,
  `/api/v1/meters/{id}/readings`) and cached on device for offline viewing;
  bills, forecast and anomaly data also come from the backend repo
  (https://github.com/FakharCh24/meterguard_backend, cloned locally as the
  sibling folder `../meterguard_backend`) via `src/services/api.ts`.
  Phone-only data from older app versions (`mg_meters`/`mg_readings`) is only
  kept until the one-time upload in `src/services/migration.ts` succeeds
- Never call `fetch` directly from screens; use the helpers in `src/services/api.ts`
- Keep backend feature engineering (`app/services/features.py` in the backend
  repo) shared between training and inference
- Keep components modular
- Prefer reusable UI primitives

---

# UI Rules

Prioritize:
1. readability
2. fast interaction
3. dense useful information

Do not prioritize:
- visual flair
- trendy aesthetics
- dribbble-style layouts

---

# Architecture Rules

- Business logic should not live inside screens
- Reusable calculations belong in utils/
- Storage logic belongs in services/
- Components should remain presentational where possible

---

# Code Style

- Prefer beginner-friendly readable code
- Avoid overengineering
- Avoid deeply nested abstractions
- Keep naming explicit

---

# When uncertain

Prefer:
- simpler solution
- more maintainable solution
- more readable solution