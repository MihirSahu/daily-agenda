# Daily Schedule Checklist

A fullstack Next.js app for tracking your daily routine with Clerk authentication and Convex real-time backend.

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

- A [Clerk](https://clerk.com) account and application
- A [Convex](https://convex.dev) account and project

### Environment Variables

Create a `.env.local` file with:

```
CONVEX_DEPLOYMENT=...
NEXT_PUBLIC_CONVEX_URL=...
NEXT_PUBLIC_CONVEX_SITE_URL=...

CLERK_FRONTEND_API_URL=...
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...
CLERK_SECRET_KEY=...
```

### Run

```bash
# Install dependencies
npm install

# Dev mode (runs Next.js + Convex dev server)
npm run dev

# Build for production
npm run build

# Start production
npm start
```

Then visit `http://localhost:3000`, sign in, and start tracking.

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

Edit the schedule arrays in `src/app/page.tsx` — each item has a `time`, `label`, `icon`, and `type` (which determines the color coding).
