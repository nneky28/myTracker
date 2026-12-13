# MyFit Companion

A calm, mobile-first Progressive Web App (PWA) for personal wellness, Nigerian & international nutrition tracking, hydration, weight trends, body measurements, workouts, optional fasting, sleep, and sustainable goals.

Built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Recharts**, and **Supabase**.

## Getting started

```bash
pnpm install # or npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. You can install it to your mobile or desktop home screen as a PWA.

### Running tests & checks

```bash
npm run test       # Deterministic nutrition & BMR engine unit tests
npm run typecheck  # TypeScript strict check
npm run build      # Production build
```

## Persistence & Supabase setup

MyFit Companion works immediately in **Local PWA mode** (`localStorage`) so you can log meals, water, weight, workouts, fasting, and sleep right away—even offline.

To enable cloud authentication and multi-device sync with Supabase:

1. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
2. Run the SQL migrations in `supabase/migrations/` in order:
   - `202612130001_initial_schema.sql`
   - `202612130002_full_wellness_schema.sql`
3. Every user-owned table has Row Level Security (RLS) enabled by default.

## Included capabilities (Layer 1 + Layer 2 + PWA)

- **Guided 7-step Onboarding** with Mifflin-St Jeor BMR/maintenance calculations and safety flags
- **Dashboard / Overview** with daily calories, protein/carbs/fat/fibre progress, hydration quick-add, weight summary, weekly movement, today's meals, and contextual notes
- **Nutrition & Nigerian Food Catalogue** with 35+ curated Nigerian & international foods (jollof rice, eba, amala, pounded yam, egusi, ogbono, efo riro, okra, moi moi, akara, boli, ofada rice, etc.), transparent household portions (`wrap`, `ladle`, `bowl`, `serving spoon`, `piece`, `g`), verification badges, meal diary, and private custom foods
- **Activity, Optional Fasting & Sleep** tracking
- **Progress & Analytics** with weight moving-average charts (7D–All), body measurements, 7-day hydration chart, 14-day habit grid, and CSV/JSON data export
- **Goals & Settings** with versioned goal history, reminder preferences, and privacy controls
