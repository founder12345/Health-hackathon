# SIGNAL competition runbook

## Setup and reset

Use [the private Cloud preview](https://6101c32085e08191b4d9be8cffb57e3f--3000--preview.chatgpt.site/) while the review workspace is running. It uses browser storage and the deterministic summary. For repeated runs, open **Settings → Reset to demo data**, then return to **Overview**. This resets the current fictional session. Use a fresh browser profile if you need to preserve an earlier rehearsal.

**Alex Morgan** is a fictional 45-year-old office worker tracking long-term mobility and independence. The seed includes weeks of lower-back observations, earlier check-ins, mobility, sleep and energy ratings, resolved concerns, and a fictional GP appointment.

## Live sequence (target 90–120 seconds)

| Time | Show | Expected result |
| --- | --- | --- |
| 0–20 s | **Overview**. Point to fictional Alex, recurring lower-back observations, and functional trends. | Longitudinal history and sample-based trends are visible on first load. |
| 20–55 s | **Body Map → Back → Lower back → Add observation**. For the fictional scenario select **None of these — continue**, **Ache**, **Today**, **Comes and goes**, **Not at all**, then **Not yet**. Pick **Tomorrow** and save. | A new observation and one simulated reminder are recorded. |
| 55–75 s | Open **Health Timeline**, then show **Overview**. Use **Generate AI summary** only when enabled. | The new entry is visible and the descriptive summary reflects the updated record. |
| 75–100 s | Open **Follow-Ups**, select **Simulate 3 days**, and complete the new follow-up as **Resolved**. Show the resolved count on **Overview**. | The timeline gains a response and the resolved count rises by one. |
| 100–120 s | Open **Reports**, select **Lower back**, and show the patient-reported print view. | The report includes dated observations and follow-ups for discussion with a professional. |

Closing line: “SIGNAL keeps a longitudinal health memory that a person can bring to a consultation.” Timing is a presentation target.

## Offline backup and troubleshooting

Before the event, build once on the presentation device with Node 24 and internet access:

```sh
cd app
npm ci
VITE_SIGNAL_SUPABASE_DEMO=false VITE_SIGNAL_AI=false npm run build
```

With the built `dist/` available, run `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist` from `app/`, then open `http://127.0.0.1:4173/#/` in Chromium. This works without an external network once built. For a live database demo use the [Supabase runbook](../supabase/README.md) and [environment example](../app/.env.example). The backup needs no service credentials.

- AI unavailable → show the labeled descriptive summary.
- Database unavailable → choose **Use browser demo**. Browser storage is isolated from the database.
- Screen fails to load → use another navigation item or reload. If hosting or internet fails, switch to the prebuilt localhost copy.
- For Vercel, after publication approval, import the reviewed branch, choose **Vite**, set root to `app`, build to `npm run build`, and output to `dist`. Keep both demo service flags false for the static fallback. Verify the resulting URL in a fresh browser before presenting.

## Release verification

Two Chromium runs passed on the browser-storage production build and one passed on the local Supabase production build. The journey included a saved observation, a completed follow-up, the updated dashboard, print, refresh, mobile layout, and scoped reset. All 7 app and 19 engine tests passed. Lint, TypeScript, both production builds, the Deno check, and local backend tests passed. Both npm audits reported zero known vulnerabilities.

The [readiness matrix](team/READINESS.md) covers the major components. The competition candidate uses the reviewed integration branch. Élias remains separate on the frontend branch at `44ad1ea`. Hosted publication needs approval and a target project. Live AI needs the approved server-side configuration. The private preview and offline build provide the full fictional journey with descriptive fallback.
