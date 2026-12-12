# Receiptry — Invoice Review Workbench (Frontend)

Upload invoices and receipts, watch them get read by OCR, check the extracted fields next to the original document, approve them with an audit trail, and export approved expenses as CSV.

This repository is the **frontend**: Next.js 16 + React 19 + Tailwind CSS 4.

[![CI](https://github.com/srushtigajera11/receiptry-front/actions/workflows/ci.yml/badge.svg)](https://github.com/srushtigajera11/receiptry-front/actions/workflows/ci.yml)

**Live demo:** [receiptry-front.vercel.app](https://receiptry-front.vercel.app/) (click **Open a demo workspace**: no sign-up) · **API:** [receiptry-api](https://github.com/srushtigajera11/receiptry-api) · **Deployment guide:** [DEPLOYMENT.md](https://github.com/srushtigajera11/receiptry-api/blob/main/docs/DEPLOYMENT.md)

![The review screen: the invoice on the left with the total highlighted where it was read, the extracted fields on the right](docs/screenshots/review.png)

| Documents | Sign-up |
|---|---|
| ![Document list with status tabs, filters and CSV export](docs/screenshots/dashboard.png) | ![Sign-up page with the steps of a first invoice beside a live preview of the review screen](docs/screenshots/signup.png) |

---

## Features

- **Dashboard**: status tabs (needs review, waiting on supplier, approved…), search, date and amount filters, pagination and CSV export. All list state lives in the URL, so every view can be bookmarked or shared.
- **Uploads**: drag and drop several files with per-file progress. In production files go straight to object storage with signed URLs; locally they fall back to a normal multipart upload.
- **Review screen**: the PDF or image preview sits beside an editable form. Validation messages appear inline, and clicking a field highlights where it was read on the page.
- **Approval workflow**: save a draft, approve (with confirmation), raise a dispute with the supplier, archive, restore, and an activity timeline of every change.
- **Accounts**: sign up creates your own private organization; sessions use a first-party cookie.
- **One-click demo**: "Open a demo workspace" creates a private workspace with seven sample invoices in every state (to review, with a total that doesn't add up, approved, failed, waiting to be processed, archived). It's deleted after 24 hours, and a banner says so.
- **Log-in and sign-up pages that show the product**: beside the form, a live HTML copy of the review screen reads one field after another, the same link the click-to-source highlight makes. The pages ping the API on open and say "waking up the server" when the free host is slow to start.

## How it's built

- **One origin.** The browser only calls `/api/*`, which Next.js rewrites to the Express API, so the session cookie stays first-party with no CORS setup.
- **Server Components with Cache Components.** Pages render on the server, and data that depends on the session or URL streams in behind `<Suspense>` with skeletons.
- **The server decides, the UI renders.** Validation issues and the allowed actions (approve, dispute, delete…) come from the API, so buttons are never driven by their own copy of the business rules.
- **Upload guard.** `proxy.ts` rejects oversized uploads before they reach the API.

## Tech stack

Next.js 16 (App Router, Cache Components, Turbopack) · React 19 · TypeScript · Tailwind CSS 4

## Run locally

Start the [API](https://github.com/srushtigajera11/receiptry-api) first (default `http://localhost:4000`), then:

```bash
npm install
cp .env.example .env.local     # only needed if the API isn't on localhost:4000
npm run dev                    # http://localhost:3000
```

Click **Open a demo workspace** on the log-in page, log in with `demo@receiptry.com` / `demo1234` (created by the API's seed), or create your own account at `/signup`.

| Script | What it does |
|---|---|
| `dev` | Development server |
| `build` / `start` | Production build / server |
| `typecheck` | `tsc --noEmit` |
| `lint` | ESLint |

## Configuration

| Variable | Notes |
|---|---|
| `API_URL` | Server-side only. The Express API's base URL, used by the `/api` rewrite (fixed at **build** time) and by server-side fetches. On Vercel, set it before building. |

## Project structure

```
app/
  login/, signup/                          Auth pages
  (dashboard)/layout.tsx                   App shell: sidebar, header, user menu
  (dashboard)/dashboard/                   Documents: upload, filters, table, export
  (dashboard)/dashboard/documents/[id]/    Review: preview, form, approval, timeline;
                                           workflow/ holds disputes, duplicates, undo actions
  _components/                             Shared UI (status badge, dialogs, icons, backdrop,
                                           auth shell + live review preview)
  lib/                                     Server-only data access + formatting
proxy.ts                                   Rejects oversized uploads before proxying
next.config.ts                             /api rewrite, redirects, security headers
```

## Deploying

Import the repo in Vercel, set `API_URL` to the deployed API URL (Production and Preview), and deploy. The full walkthrough (Render, Neon, Upstash) is in [DEPLOYMENT.md](https://github.com/srushtigajera11/receiptry-api/blob/main/docs/DEPLOYMENT.md).
