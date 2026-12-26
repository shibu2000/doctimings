# DocTimings

> **Doctor chamber timings, live arrival status and token updates for local clinics**

DocTimings tells patients which doctor sits where, on which days and hours, and whether they are actually in the chamber right now. It starts in Paschim Medinipur, West Bengal, where most specialists visit several pharmacies, clinics and nursing homes on different days and schedules travel by word of mouth.

---

## Business Model

* **Patients:** always free. Search order is by distance and relevance only, never paid.
* **Clinics:** a free basic listing for every establishment.
* **Partner plan:** a paid monthly plan per establishment that unlocks live status (arrived, running late, now serving token, tokens full). Admins switch plans and set expiry dates in the admin panel; payment is collected manually by UPI or invoice.

---

## System Architecture

```
doctimings/
├── backend/            # Hono + TypeScript API on Cloudflare Workers, Drizzle ORM, Neon Postgres
├── web/                # Next.js 16 patient website
├── admin/              # Vite + React operations panel for the DocTimings team
├── app/                # Expo patient app (English & Bengali)
├── app-partner/        # Expo app for clinic owners, counter staff and claimed doctors
├── admin-design/       # Original admin design prototypes
├── app-design/         # Original patient app design prototypes
└── app-partner-design/ # Original partner app design prototypes
```

---

## Applications & Features

### 1. Backend API (`backend/`)
* **Stack:** Hono 4, TypeScript, Drizzle ORM, Neon Postgres (neon-http on Workers, postgres-js or PGlite on Node), Zod, Vitest.
* **Access:** roles `Super Admin`, `Operations Admin`, `District Lead`, `Verifier`, `Staff` (platform), `Partner` (clinic owners, counter staff, claimed doctors) and `Patient`.
* **Handover:** one-time 10-character access codes for clinics and doctors; public doctor profile claims reviewed by admins.
* **Sessions:** JWT bearer tokens, cut off immediately on password, role or status change, suspension, or removal from a clinic.
* **Schedules:** weekly sessions per doctor per establishment, plus dated changes (not available, changed hours, extra session).
* **Live status:** same-day arrival, delay, token and tokens-full updates per doctor per establishment, gated by the Partner plan.
* **Privacy:** doctors' personal phone and email are never returned publicly; hidden or under-review doctors and closed establishments are filtered from every public endpoint.

### 2. Patient Website (`web/`)
* Search by doctor, specialty or clinic, sorted by distance from GPS or a chosen town.
* Today's availability per doctor, weekly timings, directions and click-to-call the clinic.
* Live status on cards and doctor details, refreshed every minute.

### 3. Admin Panel (`admin/`)
* Today view of every session, with changes, live status and quick actions.
* Doctors, establishments, rooms and weekly timings; dated changes and leave.
* Access codes, profile claims, community reports, team and audit log.
* Partner plan management and expiring-plan billing list.

### 4. Patient App (`app/`)
* English and Bengali, GPS-first location with town fallback, search, doctor profiles and visit planning.

### 5. Partner App (`app-partner/`)
* Live panel: arrived, running late, next token, tokens full, left.
* Weekly timings, dated changes, rooms, doctor roster and "check your details".
* Owners invite counter staff with one-time codes shared over WhatsApp or SMS.
* Claimed doctors manage their own sessions across all their chambers.

---

## Data

The database is seeded with doctors and establishments across Paschim Medinipur hubs including Medinipur Town, Kharagpur, Ghatal, Khirpai, Chandrakona, Daspur and Ramjibanpur. The listings were compiled from public sources such as Google Search and Google Maps and are being confirmed with clinics through the Partner app; patients are asked to call and confirm before travelling.

---

## Local Development

### Prerequisites
* Node.js 20+
* npm

### Environment
```bash
cp backend/.env.example backend/.env
cp web/.env.example web/.env.local
cp admin/.env.example admin/.env.development
```

> `backend/.env` may point at the production database. Use `npm run dev:local`, which runs against a local PGlite database in `backend/.local-db`, unless you intend to work against that database.

### Run
```bash
cd backend && npm install && npm run dev:local
cd web && npm install && npm run dev
cd admin && npm install && npm run dev
cd app && npm install && npx expo start
cd app-partner && npm install && npx expo start
```

---

## Testing

```bash
cd backend
npm test
```

The suite runs every request in-process against an in-memory PGlite database with migrations and seed data applied, so it never touches a real database. It covers authentication and session safety, clinic and doctor handover, claims, sittings and dated changes, public visibility and contact privacy, validation, live status and plans, search and towns.

---

## Database Migrations

Migrations live in `backend/src/db/migrations` and are applied automatically to local and test databases. Apply new migrations to production before deploying a backend that depends on them.

---

## Deployment

* **API:** Cloudflare Workers via `npm run deploy` in `backend/` (worker `doctimings-api`); secrets `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS`.
* **Website and admin:** Vercel projects `doctimings` and `doctimings-admin`.
* **Android:** EAS Build profiles for APK and AAB, distributed through the Indus Appstore.

---

## Author & Maintainer

* **Author:** Shibu Dhara ([@shibu2000](https://github.com/shibu2000))
* **Organization:** DocTimings
