# MVP Execution Plan

---

# Phase 1 — Project Setup

## Tasks
- Initialize Expo app
- Setup TypeScript
- Configure ESLint + Prettier
- Setup folder structure
- Install navigation
- Setup Zustand
- Setup local storage
- Setup theme system

## Deliverable
Basic app shell running.

---

# Phase 2 — Design System

## Tasks
- Create color tokens
- Create typography system
- Create spacing scale
- Create reusable button
- Create card component
- Create input component

## Deliverable
Reusable UI foundation.

---

# Phase 3 — Meter Management

## Tasks
- Add meter screen
- Edit meter screen
- Delete meter
- Meter list UI
- Persist meters locally

## Deliverable
Functional meter management.

---

# Phase 4 — Reading System

## Tasks
- Add reading form
- Validate reading inputs
- Store readings
- Calculate consumption
- Handle invalid readings

## Deliverable
Working consumption tracking.

---

# Phase 5 — Dashboard

## Tasks
- Current consumption card
- Remaining safe units
- Daily average
- Threshold progress bar
- Last reading summary

## Deliverable
Core dashboard complete.

---

# Phase 6 — Charts & Analytics

## Tasks
- Monthly chart
- Consumption trends
- Meter comparison
- History list

## Deliverable
Analytics module complete.

---

# Phase 7 — UX Improvements

## Tasks
- Empty states
- Loading states
- Smooth animations
- Better form UX
- Error handling

## Deliverable
Production-like MVP.

---

# Phase 8 — Testing

## Tasks
- Test calculations
- Test local persistence
- Test edge cases
- Test multiple meters

## Deliverable
Stable MVP.

---

# Recommended Build Order

1. Theme
2. Reusable UI
3. Meter CRUD
4. Reading logging
5. Dashboard calculations
6. Charts
7. Polish

---

# Suggested Git Commits

## Setup
- chore: initialize expo app
- chore: setup project structure

## Design
- feat: add design system
- feat: create reusable UI components

## Features
- feat: implement meter management
- feat: implement reading tracking
- feat: add consumption analytics

## Polish
- fix: improve calculation edge cases
- style: refine dashboard UI

---

# Copilot Experiment Strategy

## Goal
Force Copilot to follow project-specific design language instead of generic UI generation.

---

# Instructions Strategy

Create:
- DESIGN_SYSTEM.md
- UI_RULES.md
- COMPONENT_PATTERNS.md

Reference them directly in prompts.

---

# Example Prompt Pattern

"Follow DESIGN_SYSTEM.md strictly.
Do not use generic gradients, glassmorphism (except the floating bars in DESIGN_SYSTEM.md), oversized shadows, or random spacing.
Use utility-first minimal design with dense information layout."

---

# Expected Result

Copilot output becomes:
- more consistent
- less template-like
- aligned with product identity