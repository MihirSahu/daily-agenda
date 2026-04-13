# Daily Schedule Checklist

A fullstack Next.js app for tracking your daily routine with Clerk authentication and Convex real-time backend.

**Showcase:** [agenda-showcase.mihirsahu.sh](https://agenda-showcase.mihirsahu.sh) (the showcase site lives in [`website/`](website))

![Daily checklist, flow tracking and sleep history](docs/screenshots/features.png)

## Features

- **3 schedule types**: Gym Day, Boulder Day, Weekend — toggle between them
- **Daily checklist**: Tap to check off completed items, auto-saves with optimistic updates
- **Authentication**: Clerk-powered sign-in/sign-up
- **Real-time storage**: Convex backend with instant sync
- **14-day streak view**: Color-coded history of completion rates
- **Date navigation**: Check off past/future days
- **Progress bar**: Real-time completion percentage
- **Bulk zip export**: Download all saved days as a zip organized by year/month/week/day for Obsidian
- **Light/dark theme**: Toggle with localStorage persistence

## Setup

### Prerequisites

- A [Clerk](https://clerk.com) account and application (with the Convex integration enabled under **Configure** → **Integrations** → **Convex**)
- A [Convex](https://convex.dev) account and project
- If using separate Clerk dev/prod instances, the Convex integration must be enabled on **each** instance

### Environment Variables

Create a `.env.local` file (see `.env.example`):

```
NEXT_PUBLIC_APP_ENV=dev

CONVEX_DEPLOYMENT=dev:your-deployment-name
NEXT_PUBLIC_CONVEX_URL=https://your-dev.convex.cloud
NEXT_PUBLIC_CONVEX_URL_PROD=https://your-prod.convex.cloud

NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

### Run

```bash
# Install dependencies
npm install

# Dev mode (runs Next.js + Convex dev server)
npm run dev

# Dev mode against prod Convex
npm run dev:prod

# Build for production
npm run build

# Start production
npm start
```

Then visit `http://localhost:3000`, sign in, and start tracking.

### Environments

The app supports **dev** and **prod** environments via `NEXT_PUBLIC_APP_ENV`.

**What auto-switches** (no manual changes needed):
- `NEXT_PUBLIC_CONVEX_URL` vs `NEXT_PUBLIC_CONVEX_URL_PROD` — toggled in code based on `NEXT_PUBLIC_APP_ENV`

**What must be swapped manually** (Clerk reads these by exact name at runtime):
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` — set to `pk_test_...` for dev, `pk_live_...` for prod
- `CLERK_SECRET_KEY` — set to `sk_test_...` for dev, `sk_live_...` for prod

Both dev and prod Clerk values are stored as comments in `.env.local` for easy copy-paste.

**Convex server env vars** (`CLERK_FRONTEND_API_URL`) must be set separately on each Convex deployment since they run on Convex's servers, not locally:

```bash
# Set Clerk URL on Convex dev deployment (one-time)
npm run convex:env:dev

# Set Clerk URL on Convex prod deployment (one-time)
npm run convex:env:prod

# Deploy functions + schema to Convex prod
npm run convex:deploy
```

### Deploying to Vercel

**Important:** Vercel ignores `.env.local` entirely. You must set all required environment variables manually in the Vercel project settings (**Settings → Environment Variables**).

Required variables:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_APP_ENV` | `prod` |
| `NEXT_PUBLIC_CONVEX_URL` | `https://your-dev.convex.cloud` |
| `NEXT_PUBLIC_CONVEX_URL_PROD` | `https://your-prod.convex.cloud` |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `pk_live_...` |
| `CLERK_SECRET_KEY` | `sk_live_...` |

### Cloudflare DNS

Add these CNAME records in Cloudflare for your domain (`yourdomain.com` below):

| Name | Target | Proxy |
|---|---|---|
| `<app subdomain>` | `cname.vercel-dns.com` | Proxied or DNS only |
| `clerk` | `frontend-api.clerk.services` | **DNS only (grey cloud)** |
| `accounts` | `accounts.clerk.services` | DNS only |
| `clkmail` | `mail.<id>.clerk.services` | DNS only |
| `clk._domainkey` | `dkim1.<id>.clerk.services` | DNS only |
| `clk2._domainkey` | `dkim2.<id>.clerk.services` | DNS only |

The `clerk` CNAME **must not be proxied** through Cloudflare — Clerk needs to terminate TLS directly. The last 4 records (accounts, email/DKIM) are required by Clerk before it will issue SSL certificates for the Frontend API.

### Clerk Production Domain

The prod publishable key (`pk_live_...`) encodes `clerk.yourdomain.com` as the frontend API domain. Clerk's SDK fetches its JS bundles and handles auth cookies from this subdomain. All 5 Clerk DNS records must be verified in the Clerk dashboard before SSL certs are issued and the domain becomes functional.

### Convex Production

Set the Clerk frontend API URL on the prod Convex deployment (one-time):

```bash
npm run convex:env:prod
```

Deploy functions and schema to prod:

```bash
npm run convex:deploy
```

### Export

To export your archive, scroll to the bottom of the page and click `Export Full Archive (.zip)`. The app downloads a zip like `daily-agenda-export-2026-03-11.zip` with markdown files organized as `2026/03/11/2026-03-11.md`.

## Project Structure

```
src/
├── app/
│   ├── ConvexClientProvider.tsx  # Clerk + Convex provider setup
│   ├── sign-in/[[...sign-in]]/page.tsx
│   ├── sign-up/[[...sign-up]]/page.tsx
│   ├── page.tsx                 # Main checklist page
│   ├── layout.tsx               # Root layout
│   └── globals.css              # All styles (light/dark themes)
├── middleware.ts                 # Clerk route protection
convex/
├── schema.ts                    # Database schema (checklists table)
├── checklists.ts                # Query & mutation functions
└── auth.config.ts               # Clerk auth configuration
```

## Tech Stack

- **Next.js 15** (App Router, TypeScript)
- **Clerk** for authentication
- **Convex** for real-time backend and database
- **IBM Plex Mono** font

## Customizing the Schedule

Edit the schedule arrays in `src/lib/agendaData.ts` — each item has a `time`, `label`, `icon`, and `type` (which determines the color coding).
