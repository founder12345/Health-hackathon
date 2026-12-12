# Verification

The Phase 6 handover reran the following checks on the frozen implementation.

| Directory | Commands | Result |
| --- | --- | --- |
| `app/` | `npm run lint && npm test && npm run build && npm audit` | Lint and TypeScript/Vite build passed. 7 tests passed, zero failed. No known dependency vulnerabilities reported. |
| `app/longevity-engine/` | `npm run typecheck && npm test && npm audit` | Type check and build passed. 19 tests passed, zero failed. No known dependency vulnerabilities reported. |
| Repository root | `deno check --no-lock --node-modules-dir=none supabase/functions/summarize/index.ts` | Passed. |
| `app/` | `SIGNAL_TEST_URL=http://127.0.0.1:3002 SIGNAL_TEST_PRODUCTION=true SIGNAL_CHROMIUM_PATH=/usr/bin/chromium npm run test:browser` | Browser storage, mobile, refresh, print, reset and failed asset fallback passed. |
| `app/` | `SIGNAL_TEST_URL=http://127.0.0.1:3003 SIGNAL_TEST_REMOTE=true SIGNAL_CHROMIUM_PATH=/usr/bin/chromium npm run test:browser` | Local database mode, recorded follow-up, print and fallback passed. |
| `app/` | `npm run test:backend` | Local Auth, RLS isolation, revision checks, retries, follow-ups, reset and Edge fallback passed. |

The browser checks used locally served production builds. To reproduce, follow the [app test setup](../app/README.md) and [Supabase runbook](../supabase/README.md). Backend tests need `SIGNAL_TEST_SUPABASE_URL` and `SIGNAL_TEST_SUPABASE_KEY` from the local test project. The run did not exercise a live hosted provider or a published deployment. The earlier rehearsal details are in the [demo runbook](DEMO.md).
