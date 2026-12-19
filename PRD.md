# Smart Electricity Consumption Tracker (MVP)

> **Update (App DevOps lab):** the section below is the original offline MVP
> (manual meter readings). The lab extends the product with user accounts,
> monthly electricity bills stored in the cloud, next-month usage prediction
> (Random Forest), a slab-tariff bill estimate, and unusual-usage alerts
> (Isolation Forest) served by a FastAPI backend with a Continuous ML pipeline.
> Those additions are described in `README.md` and `ARCHITECTURE.md`.

## Overview

A mobile application that helps households track electricity meter consumption manually to avoid crossing electricity slab limits (e.g. 200 units).

The app allows users to:
- Add one or multiple electricity meters
- Log meter readings manually
- Calculate consumed units automatically
- View monthly consumption progress
- Analyze historical usage through charts
- Receive visual warnings when approaching safe limits

The initial MVP will work fully offline using local storage.

---

# Problem Statement

In many households, especially in Pakistan, users manually calculate electricity consumption by:
- checking the current meter reading
- comparing it with the previous bill reading
- estimating monthly unit usage

This process is repetitive, error-prone, and difficult to track consistently.

Users need a simple tool to:
- monitor electricity consumption
- stay within safe unit ranges
- avoid higher electricity slabs and expensive bills

---

# Goals

## Primary Goals
- Quickly log meter readings
- Automatically calculate consumed units
- Show remaining units before threshold
- Visualize consumption trends

## Secondary Goals
- Build scalable structure for future AI/OCR integration
- Test Copilot instruction-following workflow
- Create reusable mobile design system

---

# Non-Goals (MVP)

These features are NOT included initially:
- Authentication
- Cloud sync
- Backend/database server
- AI/OCR image extraction
- Smart meter integration
- Real-time bill prediction
- Notifications/reminders

---

# Target Users

## Primary Users
- Families tracking monthly electricity usage
- Users trying to stay under slab limits
- Multi-meter households

## Secondary Users
- Tenants managing separate portions
- Small shops/offices

---

# Core Features

## 1. Meter Management
Users can:
- Add meters
- Edit meter info
- Delete meters

### Meter Fields
- Meter name
- Meter number (optional)
- Safe monthly limit (default: 200)
- Current billing cycle start date

---

## 2. Reading Logging
Users manually enter:
- Current meter reading
- Reading date

System calculates:
- Units consumed
- Daily average
- Remaining safe units

---

## 3. Consumption Dashboard
Dashboard displays:
- Current month consumption
- Remaining safe units
- Daily average usage
- Progress toward threshold
- Last reading date

---

## 4. History & Analytics
Charts for:
- Monthly consumption
- Daily average usage
- Meter-wise comparison

---

# User Flow

## First-Time User
1. Open app
2. Add first meter
3. Enter initial reading
4. View dashboard

## Returning User
1. Open app
2. Select meter
3. Add new reading
4. Updated analytics shown automatically

---

# Future Roadmap

## Phase 2
- Notifications/reminders
- Export reports
- Estimated bill calculation
- Slab prediction system

## Phase 3
- OCR bill scanning
- AI meter image reading
- Cloud backup
- Multi-device sync

---

# Success Metrics

## MVP Success
- Reading logging takes < 10 seconds
- Consumption calculation is accurate
- User can understand usage instantly

## Technical Success
- Fully offline
- Fast app startup
- Clean scalable architecture

---

# Tech Stack

## Frontend
- React Native
- Expo

## State Management
- Zustand

## Local Database
- AsyncStorage or MMKV

## Charts
- react-native-chart-kit

## Navigation
- React Navigation

## Forms
- React Hook Form + Zod

---

# Design Principles

- Minimal UI
- Fast interactions
- Large readable numbers
- Utility-first experience
- Dark mode friendly
- Charts should feel simple, not overwhelming

---

# Risks

## User Retention
Manual logging may reduce long-term engagement.

## Data Accuracy
Users may enter incorrect readings manually.

## Device Storage
No cloud backup initially means data loss risk.

---

# Unique Differentiator

Unlike generic utility apps, this app focuses specifically on:
- slab optimization
- safe usage tracking
- Pakistani household electricity behavior