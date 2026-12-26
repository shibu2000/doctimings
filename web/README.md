# DocTimings Web

Patient website for DocTimings: find doctors near you, see which chamber they sit at, on which days and at what time, and whether they are available today.

Built with Next.js (App Router), React 19, Tailwind CSS v4 and lucide-react.

## Development

```bash
npm install
npm run dev
```

The site runs on http://localhost:3001. Browser requests to `/api/v1/*` are proxied to the backend set in `BACKEND_INTERNAL_URL` (see `.env.example`); without it they go to the production API. Set `NEXT_PUBLIC_SITE_URL` to the public site address so canonical links, Open Graph tags, `robots.txt` and `sitemap.xml` use it (on Vercel the production domain is used automatically). Set `NEXT_PUBLIC_API_URL` to the public API origin (for example `https://doctimings-api.sdx-craft.workers.dev`) in production so analytics events go straight from the browser to the API: the API rate-limits events per visitor IP, and through the proxy every visitor shares the host's IP. The site's origin must be allowed by the API's `CORS_ORIGINS`.

## Scripts

- `npm run dev` starts the dev server on port 3001
- `npm run build` creates a production build
- `npm run start` serves the production build on port 3001
- `npm run lint` runs ESLint

## Structure

- `src/app/page.tsx` search page: location, filters, results with pagination
- `src/app/privacy/page.tsx` privacy policy
- `src/components` UI components, including the shared `Modal`
- `src/hooks/useSearchLocation.ts` location flow: GPS first, then the last picked town, then the default town
- `src/lib/api.ts` API client for search, towns, doctor detail, live feed, `/meta` (specialties, cached in memory) and fire-and-forget `/events`
- `src/lib/share.ts` share text and links for a doctor (`/?doctor=<id>` opens that doctor's details)
- `src/lib/ui.ts` shared button, chip and field styles; `src/lib/tone.ts` status tones shared by availability and live badges
- `src/app/robots.ts`, `src/app/sitemap.ts` metadata routes
- `src/lib/config.ts` contact WhatsApp number, email and app store links
- `src/app/globals.css` design tokens (`@theme`) and animations
