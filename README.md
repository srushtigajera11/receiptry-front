# Receiptry — frontend

Next.js frontend for **Receiptry — Invoice Review Workbench**: a dashboard to upload invoices and receipts, watch them get processed, review extracted fields next to the original document, approve them with an audit trail, and export approved expenses as CSV.

API: [receiptry-api](https://github.com/srushtigajera11/receiptry-api) · Deployment guide: [receiptry-api/docs/DEPLOYMENT.md](https://github.com/srushtigajera11/receiptry-api/blob/main/docs/DEPLOYMENT.md)

## Highlights

- **One origin** — all API calls go to `/api/*`, which Next rewrites to the Express API, so the session cookie is first-party (no CORS / third-party cookies)
- **Server Components + Cache Components** — pages render on the server; data that depends on the session or URL streams in behind `<Suspense>` with skeletons
- **URL-driven lists** — status tabs, search, date/amount filters and pagination live in the query string (bookmarkable), via `next/form`
- **Uploads** — drag & drop with per-file progress; uploads straight to object storage with signed URLs in production, multipart locally
- **Review screen** — PDF/image preview beside an editable form with inline validation, Save draft, Approve (confirmation dialog), Archive, activity timeline
- **Theming** — design tokens in `app/globals.css` with automatic dark mode; responsive down to phone width

## Tech stack

Next.js 16 (App Router, Cache Components, Turbopack) · React 19 · TypeScript · Tailwind CSS 4

## Getting started

Run the [API](https://github.com/srushtigajera11/receiptry-api) first (default `http://localhost:4000`), then:

```bash
npm install
cp .env.example .env.local     # only needed if the API isn't on localhost:4000
npm run dev                    # http://localhost:3000
```

Log in with `demo@receiptry.com` / `demo1234` (created by the API's seed), or create your own account at `/signup` — each sign-up gets its own private organization.

| Script | |
|---|---|
| `dev` | Development server |
| `build` / `start` | Production build / server |
| `typecheck` | `tsc --noEmit` |
| `lint` | ESLint |

## Configuration

| Variable | Where | Notes |
|---|---|---|
| `API_URL` | server-side only | Express API base URL. Used by the `/api` rewrite (fixed at **build** time) and by server-side fetches (read at **run** time) — set it for both on Vercel. |

## Structure

```
app/
  login/                         Login page (Client Component form)
  (dashboard)/layout.tsx         App shell: sidebar, header, user menu
  (dashboard)/dashboard/         Documents: upload, stats, filters, table, export
  (dashboard)/dashboard/documents/[id]/   Detail: preview, review form, approval, timeline
  _components/                   Shared UI (icons, logo, status badge, confirm dialog)
  lib/                           Server-only data access (auth, documents) + formatting
proxy.ts                         Rejects oversized multipart uploads before proxying
next.config.ts                   /api rewrite, redirects, security headers
```

## Deploying to Vercel

Import the repo in Vercel, set `API_URL` to the Render API URL (Production + Preview) and deploy. Full walkthrough including Render, Neon (database and file storage) and Upstash: [DEPLOYMENT.md](https://github.com/srushtigajera11/receiptry-api/blob/main/docs/DEPLOYMENT.md).
