# SIGNAL Phase 4 readiness

The release candidate is for the fictional hackathon demo. It uses the existing React/Vite MVP, a shared deterministic longevity engine, optional Supabase storage, and the existing summary Edge Function. Start with the [app runbook](../../app/README.md) and [Supabase runbook](../../supabase/README.md).

## Feature status

| Feature | Status | Evidence or dependency |
| --- | --- | --- |
| Alex demo, browser storage, reset | WORKING AND TESTED | Production build journey passes, including refresh, invalid import, and reset. |
| Body map, questionnaire, timeline | WORKING AND TESTED | Browser journey covers region selection, keyboard dialogs, recording, and timeline refresh. The existing urgency prompts are prototype copy. |
| Observation counts, recurrence, discomfort and functional trends | WORKING AND TESTED | Engine and app tests cover sparse, invalid, conflicting, and resolved records. |
| Optional database persistence and authentication | WORKING AND TESTED | Local PostgreSQL, Supabase Auth, and PostgREST exercise owner isolation, retries, rollback, and scoped reset. |
| Follow-up recording | WORKING AND TESTED | The saved response reaches history and the printable report. |
| Reminder delivery | SIMULATED | The in-app clock drives reminders. |
| Preventive care tracking | WORKING AND TESTED | Completed actions use recorded completion dates. |
| Consultation report and print | WORKING AND TESTED | Selected records and questions appear in a patient-reported print view. Chromium verified it at desktop and mobile widths. |
| Descriptive fallback and optional AI | PARTIALLY WORKING | Deterministic fallback and fixture-selected summaries were tested. Live provider and hosted Edge checks require project configuration. |
| Élias avatar/chat | BLOCKED | Separate frontend branch and app entry point, reviewed at `37f88ed`. Frontend and backend owners need to agree on the UI mount, authentication, and safety contract before integration. |
| Hosted deployment | BLOCKED | Vercel-compatible static builds passed locally. A dedicated Supabase project, hosting approval, and hosted smoke test are pending. |
| Real-patient deployment, clinical validation, and external notifications | NOT IMPLEMENTED | Outside the fictional hackathon demo. |

## Fixed in priority order

1. Browser imports and database responses share nested-record validation. Invalid relations, duplicate IDs, and missing required fields fail before they reach rendering.
2. Legacy status inference now preserves conflicting same-time reports regardless of response order. An explicit recorded status still wins at its recorded time.
3. Save retries match both the original revision and a hash of the same payload. Initialization refuses to adopt an existing unrelated profile. RLS stays in force.
4. The summary route accepts only a bounded revision body. The browser reuses a successful or in-flight summary for the same signed-in revision, and failures can be retried. The response still comes from a catalog of verified statements.
5. Dialogs contain keyboard focus and restore it to the opener. Secondary screens load on demand and a failed route can recover through navigation or reload.

The initial browser-demo JavaScript went from **411.7 kB to 361.8 kB** before compression, about **12% smaller**. Secondary screen code loads on demand. The database-enabled build also emits the Supabase SDK as a separate chunk loaded on connection. These are build sizes, not production latency measurements.

## Verification

Run the app commands from `app/`. Run the engine commands from `app/longevity-engine/`.

| Check | Result |
| --- | --- |
| App `npm run lint`, `TZ=America/Los_Angeles npm test`, and `npm run build` | Lint and TypeScript/Vite production build passed. 7 app tests passed. |
| Engine `npm run typecheck` and `npm test` | 19 tests passed and the package type check passed. |
| App `npm run test:browser` with `SIGNAL_TEST_PRODUCTION=true` against the static build | Browser demo, keyboard dialog behavior, invalid import, and recovery after a failed route asset passed. |
| App `npm run test:browser` with `SIGNAL_TEST_REMOTE=true` against the static database build | Database journey, duplicate-AI-call regression, delayed invalid database response, and browser fallback passed. |
| App `npm run test:backend` against local Auth, PostgreSQL, PostgREST, and Deno | Two-session RLS isolation, safe reset, retry replay and mismatch, invalid write rollback, unauthorized requests, bounded AI request body, and Edge fallback passed. |
| From the repository root, `deno check --no-lock --node-modules-dir=none supabase/functions/summarize/index.ts` | Passed. |
| App and engine `npm audit` | Both reported zero known vulnerabilities when checked. |
| Targeted Git secret-pattern scan | Zero matching paths across the 17 reachable commits at audit time. This scan does not establish that every kind of secret is absent. |

## Before hosting or using real data

- **P0 for any real use:** Obtain clinical review of all escalation copy and localization, define intended use, and establish clinical validation. Assess privacy obligations and data governance, including consent, retention, access, incident response, and GDPR, French HDS, and EU MDR applicability with qualified reviewers. Keep medical interpretation, diagnosis, and treatment outside the current product. Body-map colors reflect recorded status only. Empty ratings stay unknown.
- **P1 for a hosted demo:** The backend owner should supply a dedicated Supabase project, review legacy rows before validating the ownership constraints, configure provider secrets and service quotas, and run a hosted smoke test. Keep live provider access restricted to the approved demo audience until project-level rate limits and credential budgets are verified.
- **P1 coordination:** The repository is public. Keep personal information, real patient data, and credentials out of Git and demo inputs. The frontend and backend owners should review Élias independently before any merge.
