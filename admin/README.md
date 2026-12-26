# DocTimings Admin

Operations panel for the DocTimings team: listings, timings, access, plans, insights and reports.

Built with Vite, React 19, React Router 7, TanStack Query 5 and Tailwind CSS v4.

## Development

```bash
npm install
npm run dev
```

The panel runs on http://localhost:5173 and talks to the API in `VITE_API_URL` (for local work, `http://localhost:4000/api/v1` with the backend started by `npm run dev:local`).

## Environment

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | API base including `/api/v1` |
| `VITE_SITE_URL` | Public website address used for public page links and posters |

## Scripts

- `npm run dev` starts the dev server
- `npm run build` type-checks and builds for production
- `npm run lint` runs Oxlint
- `npm run preview` serves the production build

## Pages

- **Today:** every session today with changes, live status and quick actions
- **Doctors and Establishments:** details, rooms, weekly timings, dated changes, access codes, plan, patient interest and public page links
- **Import:** CSV bulk import with template, preview, row checks and duplicate detection
- **Insights:** platform totals, trends and top clinics
- **Claims, Reports, Team:** doctor profile claims, community reports, team members and roles

Admin-only screens and actions are hidden from the Staff role.

## Deployment

Pushing to `main` deploys the Vercel project `admin-doctimings` (https://admin-doctimings.vercel.app).
