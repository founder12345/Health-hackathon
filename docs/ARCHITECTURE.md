# SIGNAL architecture

React, TypeScript, Tailwind and Vite serve a static hash-routed app. `app/src/main.tsx` mounts `App.tsx`, which provides the store, shell and routes for overview, body map, timeline, follow-ups, preventive care, reports and settings. Secondary screens load on demand, with an error boundary for failed screens. `pages/` owns screens and `components/` holds reusable forms, charts and visual controls.

```mermaid
flowchart LR
  Form[Body map questionnaire] --> Store[React demo store]
  Response[Follow-up response] --> Store
  Store <--> Local[Browser storage]
  Store <--> RPC[Optional Supabase RPCs]
  RPC <--> DB[PostgreSQL with RLS]
  Store --> Adapter[Longitudinal adapter]
  Adapter --> Engine[Deterministic snapshot]
  Engine --> UI[Dashboard, timeline and report]
  DB --> Edge[Authenticated summarize function]
  Edge --> Server[Same adapter and engine]
  Server --> Context[AI context and verified statements]
  Context --> Provider[Optional provider selects statements]
  Provider --> UI
  Engine --> Fallback[Descriptive fallback]
  Fallback --> UI
```

`app/src/lib/types.ts` defines the UI model. `demo-validation.ts` checks fictional records and references. `demo-contract.ts` translates the database snapshot; `demo-api.ts` and `demo-storage.ts` handle transport, retries and revision state. `longitudinal.ts` maps UI records to engine inputs. The pure engine under `app/longevity-engine/src/` exposes its public interface through `index.ts`. Synthetic seeds live in `app/src/lib/seed.ts` and the engine's `demo.ts`.

Browser storage requires no account. The optional database uses Supabase anonymous sign-in with an authenticated JWT and ownership policies. The browser sends the summary revision; the Edge Function reads the caller's records and builds its own context. Provider or transport failure leaves the deterministic description available. A stale write prompts reloading the saved revision; a disconnected browser can run the isolated demo.

See [API](API.md), [database](DATABASE.md), and [deployment](DEPLOYMENT.md). Hosted operations and an Élias integration are future work. The separate frontend branch has its own assistant entry point.
