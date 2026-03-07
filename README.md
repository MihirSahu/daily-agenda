# Daily Schedule Checklist

A fullstack Next.js app for tracking your daily routine with authentication and persistent storage.

## Features

- **3 schedule types**: Gym Day, Boulder Day, Weekend — toggle between them
- **Daily checklist**: Tap to check off completed items, auto-saves
- **Authentication**: Register/login with username + password (bcrypt-hashed)
- **Persistent storage**: JSON file-based database — survives restarts
- **14-day streak view**: Visual history of completion rates
- **Date navigation**: Check off past/future days
- **Progress bar**: Real-time completion percentage

## Setup

```bash
# Install dependencies
npm install

# Build
npm run build

# Start (production)
npm start

# Or dev mode
npm run dev
```

Then visit `http://localhost:3000`, create an account, and start tracking.

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/route.js      # Login, register, logout, session check
│   │   ├── checklist/route.js  # Get/save daily checklist
│   │   └── history/route.js    # Get completion history
│   ├── login/page.js           # Login/register page
│   ├── page.js                 # Main checklist page
│   ├── layout.js               # Root layout
│   └── globals.css             # All styles
├── lib/
│   ├── auth.js                 # Password hashing, session management
│   ├── db.js                   # JSON file-based database
│   └── schedule.js             # Schedule data definitions
├── middleware.js                # Route protection
data/                            # Auto-created — stores users.json + checklist.json
```

## Tech Stack

- **Next.js 14** (App Router)
- **bcryptjs** for password hashing
- **JSON file store** for persistence (no external DB needed)
- **Cookie-based sessions** (base64 encoded, httpOnly)

## Customizing the Schedule

Edit the schedule arrays in `src/app/page.js` — each item has a `time`, `label`, `icon`, and `type` (which determines the color coding).
