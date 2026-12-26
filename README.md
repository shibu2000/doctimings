# DocTimings

> Doctor chamber timings, live arrival status and token updates for local clinics in West Bengal.

DocTimings tells patients which doctor sits where, on which days and hours, and whether they are actually in the chamber right now. In Paschim and Purba Medinipur most specialists visit several pharmacies, clinics and nursing homes on different days, and schedules travel by word of mouth. DocTimings puts those schedules in one place, in English and Bengali.

| | Link |
|---|---|
| Website | https://doctimings.vercel.app |
| Website (Bengali) | https://doctimings.vercel.app/bn |
| Admin panel | https://admin-doctimings.vercel.app |
| API | https://doctimings-api.sdx-craft.workers.dev/api/v1 |
| Patient app (Android APK) | https://github.com/shibu2000/doctimings/releases/latest/download/DocTimings.apk |
| Partner app (Android APK) | https://github.com/shibu2000/doctimings/releases/latest/download/DocTimings-Partner.apk |

---

## Business model

- **Patients:** always free. Search order is by distance and relevance only and is never influenced by plan, live status or analytics.
- **Free plan (every clinic):** public listing, doctor and clinic pages, weekly timings, dated changes (not available, changed hours, extra session), share links and a printable QR poster.
- **Partner plan (paid, per establishment):** live status (arrived, running late, now serving token, tokens full, left) and patient-interest insights (views, calls, directions, shares). Admins switch plans and set expiry dates; payment is collected manually by UPI or invoice, and an expired plan falls back to Free automatically.

---

## Repository

```
doctimings/
├── backend/            Hono API on Cloudflare Workers, Drizzle ORM, Neon Postgres
├── web/                Next.js 16 patient website (English and Bengali)
├── admin/              Vite + React operations panel for the DocTimings team
├── app/                Expo patient app (English and Bengali)
├── app-partner/        Expo app for clinic owners, counter staff and claimed doctors
├── admin-design/       Original admin design prototypes
├── app-design/         Original patient app design prototypes
└── app-partner-design/ Original partner app design prototypes
```

---

## Applications

### Backend API (`backend/`)
- **Stack:** Hono 4, TypeScript, Drizzle ORM, Neon Postgres (neon-http on Workers, postgres-js or PGlite on Node), Zod, Vitest.
- **Roles:** platform roles `Super Admin`, `Operations Admin`, `District Lead`, `Verifier`, `Staff`; `Partner` for clinic owners, counter staff and claimed doctors; `Patient`.
- **Handover:** one-time 10-character access codes for clinics and doctors; public doctor profile claims reviewed by admins.
- **Sessions:** JWT bearer tokens, cut off immediately on a password, role or status change, suspension, or removal from a clinic.
- **Schedules:** weekly sessions per doctor per establishment, dated changes and same-day live updates, all computed in IST.
- **Directory:** compact public endpoints for server-rendered doctor, clinic, town and specialty pages.
- **Insights:** anonymous daily counters per clinic and doctor; events from the clinic's own staff, platform staff and the linked doctor are ignored.
- **Privacy:** doctors' personal phone and email, owner names, licence numbers, plans and staff names are never returned publicly; hidden doctors and inactive establishments are filtered from every public endpoint.

| Route group | Purpose |
|---|---|
| `/search`, `/doctors`, `/establishments`, `/schedules` | Search and listing data |
| `/directory` | Public index, town pages and clinic pages for the website |
| `/locations/towns` | Towns with Bengali names and doctor counts |
| `/live` | Today's live status (Partner plan to post) |
| `/events`, `/establishments/:id/stats`, `/admin/stats` | Patient-interest insights |
| `/meta` | Shared specialty, establishment type and plan lists |
| `/reports` | Wrong timing and missing clinic reports |
| `/auth`, `/admin`, `/audit` | Accounts, team, claims and audit log |

### Website (`web/`)
- Search by doctor, specialty or clinic, sorted by distance from GPS or a chosen town, with today's availability and live status.
- Crawlable pages for every doctor (`/doctor/<name>-<id>`), clinic (`/clinic/<name>-<id>`), town (`/town/<id>`), town and specialty (`/town/<id>/<specialty>`) and `/towns`, each with JSON-LD, Open Graph images for WhatsApp previews and a generated sitemap.
- Full Bengali site under `/bn` with hreflang alternates and a language switcher.
- Printable A4 bilingual QR poster per clinic (`/clinic/<slug>/poster`), WhatsApp sharing, "Report wrong timing" and "Is your clinic missing?" forms.
- Direct download links for both Android apps from the latest GitHub release.

### Admin panel (`admin/`)
- Today view of every session with changes, live status and quick actions.
- Doctors, establishments, rooms, weekly timings, dated changes and leave.
- CSV bulk import with preview, row checks and duplicate detection.
- Access codes, profile claims, community reports, team management and audit log.
- Plans and billing: trial, activate and extend, with a list of plans about to expire.
- Insights: platform totals, trends, top clinics and a patient-interest card per clinic.
- Public page, copy link and poster shortcuts for every listed doctor and clinic.

### Patient app (`app/`)
- English and Bengali, light and dark themes.
- GPS-first location with a searchable town picker (English and Bengali names), grouped by district and cached for offline use.
- Search, doctor profiles, clinic screens and weekly timings from the live API.
- Planned visits with local reminders (1 hour before, morning of, evening before).
- Alerts when a planned doctor is marked not available, running late or has changed hours.

### Partner app (`app-partner/`)
- Live panel: arrived, running late, next token, tokens full, left.
- Weekly timings, dated changes, rooms, doctor roster and "Check your details".
- Owners edit establishment details and invite counter staff with one-time codes.
- Claimed doctors manage their own sessions across all their chambers.
- Insights screen on the Partner plan, with a locked preview on Free.
- Share the clinic page on WhatsApp and open the printable poster.

---

## Data

Listings were compiled from public sources (Google Search, Google Maps, doctor directories and clinic websites) for Medinipur, Kharagpur, Ghatal, Khirpai, Chandrakona, Daspur, Ramjibanpur, Jhargram, Tamluk, Haldia, Contai and nearby towns. Web-sourced records carry `Pending` status and are imported only when a source gives the chamber and its days and times; clinics confirm their own details through the Partner app. Patients are always asked to call the clinic and confirm before travelling.

---

## Local development

### Prerequisites
- Node.js 20+
- npm
- For Android builds: an Expo account and EAS CLI (`npx eas-cli`)

### Environment
```bash
cp backend/.env.example backend/.env
cp web/.env.example web/.env.local
cp admin/.env.example admin/.env.development
cp app-partner/.env.example app-partner/.env
```

> `backend/.env` may point at the production database. Use `npm run dev:local`, which runs against a local PGlite database in `backend/.local-db`. Do not run `dev`, `db:push`, `db:seed` or `user:password` against `.env` unless you mean to change production.

### Run
```bash
cd backend && npm install && npm run dev:local      # API on http://localhost:4000
cd web && npm install && npm run dev                # http://localhost:3001
cd admin && npm install && npm run dev              # http://localhost:5173
cd app && npm install && npx expo start
cd app-partner && npm install && npx expo start
```

### Configuration

| App | Variable | Purpose |
|---|---|---|
| backend | `DATABASE_URL`, `JWT_SECRET` | Database and token signing (Worker secrets in production) |
| backend | `CORS_ORIGINS` | Optional allow-list; `*.vercel.app` is allowed by default |
| web | `BACKEND_INTERNAL_URL` | API origin used by the server and the `/api/v1` proxy |
| web | `NEXT_PUBLIC_API_URL` | API origin used by the browser for insight events |
| web | `NEXT_PUBLIC_SITE_URL` | Canonical site address for links, sitemap and posters |
| web | `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_PATIENT_APP_URL`, `NEXT_PUBLIC_PARTNER_APP_URL` | Optional overrides for contact and download links |
| admin | `VITE_API_URL`, `VITE_SITE_URL` | API base and public site address |
| app, app-partner | `EXPO_PUBLIC_API_URL` | API origin (set per build profile in `eas.json`) |
| app-partner | `EXPO_PUBLIC_SITE_URL`, `EXPO_PUBLIC_SUPPORT_*` | Share links and Help & Support contacts |

---

## Quality checks

```bash
cd backend && npm test && npx tsc --noEmit
cd web && npm run lint && npm run build
cd admin && npm run lint && npm run build
cd app && npx tsc --noEmit
cd app-partner && npx tsc --noEmit
```

The backend suite runs every request in-process against an in-memory PGlite database with migrations and seed data applied, so it never touches a real database. It covers authentication and session safety, handover and claims, sittings and dated changes, public visibility and contact privacy, validation, live status and plans, insights, the directory and towns.

---

## Database migrations

Migrations live in `backend/src/db/migrations` and are applied automatically to local and test databases.

| Migration | Change |
|---|---|
| `0000_init` | Core tables |
| `0001_access` | Clinic members, doctor links, invitations and claims |
| `0002_token_cutoff` | Session cutoff timestamp on users |
| `0003_live_status` | Live updates table and establishment plans |
| `0004_listing_stats` | Daily patient-interest counters |

Generate a migration with `DATABASE_URL=postgres://localhost:5432/none npx drizzle-kit generate`, review the SQL, and apply it to production before deploying a backend that depends on it.

---

## Deployment

1. **Database:** apply any new migration to production first.
2. **API:** `cd backend && npx wrangler deploy` (worker `doctimings-api`, `keep_vars` enabled). Secrets: `DATABASE_URL`, `JWT_SECRET`.
3. **Website and admin:** pushing to `main` deploys the Vercel projects `doctimings` and `admin-doctimings`.
4. **Android apps:** `npx eas-cli build -p android --profile production` in `app/` and `app-partner/`. Builds target arm64-v8a and armeabi-v7a with R8 code and resource shrinking; use `production-aab` for store bundles. EAS stores the signing keys, and every update must be signed with the same key.
5. **Release:** create a GitHub release and attach the APKs named exactly `DocTimings.apk` and `DocTimings-Partner.apk`, so the `releases/latest/download` links on the website always serve the newest build.

---

## Author

- **Author:** Shibu Dhara ([@shibu2000](https://github.com/shibu2000))
- **Contact:** shibudhara147@gmail.com
