# SIGNAL app

React, TypeScript, Vite, Tailwind, and a hash router. The default configuration runs a fictional Alex demo in the browser. The app integrates the longevity engine for body-map states, timeline, functional dashboard, follow-ups, summaries, and printable reports.

## Run locally

Use Node.js 24 for the app and its TypeScript test files.

```sh
cd app
npm ci
npm run dev
npm run lint
npm test
npm run build
```

| Screen | Route |
| --- | --- |
| Overview and functional dashboard | `#/` |
| Interactive body map and questionnaire | `#/body` |
| Health timeline and period comparison | `#/timeline` |
| Follow-ups and simulated reminders | `#/follow-ups` |
| User-recorded preventive care | `#/preventive` |
| Printable consultation report | `#/reports` |
| Data export, reset, and demo settings | `#/settings` |

## Two-minute demo

1. Start on Overview with fictional Alex, age 45. Show recurring lower-back observations on the summary card and recorded functional changes on the charts.
2. Open Body Map, turn to Back, select Lower back, and record a fictional observation through the questionnaire. Select a reminder interval.
3. Find the new observation on Health Timeline. On Follow-Ups, advance the simulated clock and record a response.
4. Return to Overview to see the recalculated counts. Open Reports, pick the region and time window, add a question, and use **Print / save as PDF**.
5. Restore the fictional seed from Settings for the next demonstration.

If browser storage is blocked, the app continues in memory with a visible status message. The urgent-symptom prompts are the MVP's existing prototype copy and still require clinical review.

## Optional database and AI

The [Supabase setup](../supabase/README.md) enables the same journey against an isolated anonymous demo session. Copy [`.env.example`](.env.example) to `.env.local` and set `VITE_SIGNAL_SUPABASE_DEMO=true`, a dedicated demo URL, and its publishable key. Use `VITE_SIGNAL_AI=true` to allow a server-side AI summary request. The app always offers a descriptive summary from the same verified data. AI unavailability is labeled.

## Verification and Vercel

`npm run test:browser` runs the full Chromium journey against a running dev or preview server. Set `SIGNAL_TEST_URL` to override `http://127.0.0.1:3000/`, and use `SIGNAL_TEST_REMOTE=true` for the database and AI-unavailable workflow. Install Chromium with `npx playwright install chromium` or set `SIGNAL_CHROMIUM_PATH` to a system Chromium path. For `npm run test:backend`, point `SIGNAL_TEST_SUPABASE_URL` and `SIGNAL_TEST_SUPABASE_KEY` at a disposable local Supabase stack with the Edge Function running and provider secrets absent.

For Vercel, use the Vite preset, set the root directory to `app`, and use `npm run build` with `dist` as the output directory. Set only the public variables from `.env.example` on Vercel. The hash router handles navigation through the static app shell. Supabase and the optional provider remain separate. Use the fictional browser demo config for a static-only deployment.
