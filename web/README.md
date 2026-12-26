# DocTimings Web

Patient website for DocTimings: find doctors near you, see which chamber they sit at, on which days and at what time, and whether they are in today. Available in English and Bengali.

Built with Next.js 16 (App Router), React 19, Tailwind CSS v4 and lucide-react.

## Development

```bash
npm install
npm run dev
```

The site runs on http://localhost:3001. Server components fetch from `BACKEND_INTERNAL_URL`, and browser requests to `/api/v1/*` are proxied there; without it both use the production API. The build does not need network access: directory pages render on demand and revalidate every 30 minutes.

## Environment

| Variable | Purpose |
|---|---|
| `BACKEND_INTERNAL_URL` | API origin for server rendering and the proxy |
| `NEXT_PUBLIC_API_URL` | API origin for browser insight events, so rate limits apply per visitor |
| `NEXT_PUBLIC_SITE_URL` | Canonical address for metadata, sitemap, share links and QR posters |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional override for the support email |
| `NEXT_PUBLIC_PATIENT_APP_URL`, `NEXT_PUBLIC_PARTNER_APP_URL` | Optional overrides for the APK download links |

## Scripts

- `npm run dev` starts the dev server on port 3001
- `npm run build` creates a production build
- `npm run start` serves the production build on port 3001
- `npm run lint` runs ESLint

## Routes

| English | Bengali | Page |
|---|---|---|
| `/` | `/bn` | Search with location, filters, live status and pagination |
| `/towns` | `/bn/towns` | All towns grouped by district |
| `/town/[townId]` | `/bn/town/[townId]` | Doctors and clinics in a town |
| `/town/[townId]/[specialty]` | `/bn/town/[townId]/[specialty]` | One specialty in a town |
| `/doctor/[slug]` | `/bn/doctor/[slug]` | Doctor page with weekly timings per chamber |
| `/clinic/[slug]` | `/bn/clinic/[slug]` | Clinic page with every doctor who sits there |
| `/clinic/[slug]/poster` | `/bn/clinic/[slug]/poster` | Printable A4 QR poster (noindex) |
| `/privacy` | `/bn/privacy` | Privacy policy |

Doctor and clinic slugs are the kebab-cased name followed by the lowercase id; stale names redirect to the canonical slug. Old `/?doctor=<id>` links still open the doctor on the search page.

## Structure

- `src/app/(en)` and `src/app/bn` thin route files with separate root layouts so `<html lang>` matches the language
- `src/views` page bodies shared by both languages
- `src/components` UI components; `src/components/directory` town, clinic and doctor directory parts
- `src/i18n` typed English and Bengali dictionaries, server and client helpers, language cookie
- `src/lib/server-api.ts` server-side API client with revalidation and timeouts
- `src/lib/api.ts` browser API client for search, towns, live feed, `/meta` and `/events`
- `src/lib/slug.ts` doctor, clinic and specialty slugs and parsing
- `src/lib/seo.ts` metadata, hreflang and JSON-LD helpers; `src/app/sitemap.ts`, `src/app/robots.ts`
- `src/lib/og.tsx` Open Graph images for doctor and clinic pages
- `src/hooks/useSearchLocation.ts` GPS first, then the last picked town, then Medinipur
- `src/lib/config.ts` contact email, WhatsApp number and app download links
- `src/app/globals.css` design tokens and print styles
