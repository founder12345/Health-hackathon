# app/
Frontend: React + TypeScript + Tailwind (Vite). The full SIGNAL MVP from the brief.

## Run
```bash
cd app
npm install
npm run dev      # http://localhost:5173
npm run build    # static build in app/dist (relative paths, hash routing)
```

## What's inside
| Page | Route | Brief feature |
|---|---|---|
| Overview | `#/` | Dashboard, AI summary card, due follow-ups, mini body map, functional health (F) |
| Body Map | `#/body` | Interactive SVG map, front/back, 16 regions, left/right, list alternative (A) + check-in (B) |
| Health Timeline | `#/timeline` | Chronological history, region filter, week/month/year, compare periods, intensity chart (D) |
| Follow-Ups | `#/follow-ups` | Due/upcoming/completed, simulated notifications and time (E) |
| Preventive Care | `#/preventive` | User-recorded calendar, no generated recommendations (G) |
| Reports | `#/reports` | Consultation report, print / save as PDF, editable questions (H) + full summary (C) |
| Settings | `#/settings` | Export / import / delete data, demo reset, safety & limitations |

## Code map
```
src/
  lib/
    types.ts      domain types (mirror supabase/migrations/0001_init.sql)
    regions.ts    the 16 body regions
    store.tsx     local-first store (reducer + localStorage), simulated clock, toasts
    seed.ts       FICTIONAL demo profile "Alex", 45
    insights.ts   descriptive summary engine (rule-based, traceable to records)
    safety.ts     urgent-symptom screening list, emergency numbers, caveats
    dates.ts      date helpers
  components/     BodyFigure (SVG), CheckInFlow, Observation (detail, follow-up, consultation),
                  FunctionalDashboard, SummaryCard, TrendChart, Layout, ui primitives
  pages/          one file per route
```

## Demo script (≈2 min)
1. Overview: fictional Alex, open observations, summary card flags recurring lower-back discomfort.
2. Body Map → Back → Lower back → **Add observation**: safety check → ache → last few days → 7/10 → "Quite a bit" → save with a 3-day follow-up.
3. Timeline shows the new entry and the intensity trend.
4. Follow-Ups → **Check in** on the due one, then **Simulate 3 days**: the bell shows the new follow-up.
5. Overview: functional check-in, then Reports → **Print / save as PDF**.

## Important limits
- Data lives in the browser (localStorage). Supabase schema with RLS is ready in `supabase/migrations`; wiring the store to it is the next backend step.
- The urgent-symptom list in `lib/safety.ts` is a **placeholder that has not been reviewed by a clinician**.
- The summary engine is rule-based for reliability; `supabase/functions/summarize` is the LLM scaffold behind the same contract.
