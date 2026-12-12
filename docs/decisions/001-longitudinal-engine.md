# 001 — Longitudinal engine boundary

**Context.** Timeline, dashboard, reports, and AI summaries need consistent calculations over self-reported records. Supabase migrations and the React app are being developed independently.

**Decision.** Implement deterministic calculations in a dependency-free TypeScript library under `app/longevity-engine/`. Callers supply normalized records and an explicit cutoff. The backend owns authorization, persistence, and scheduling. Reports and analytics consume the same observation history.

**Consequences.** The engine is testable with fictional records before the schema and UI land. The frontend and backend must agree on the mappings, labels, score direction, and status history in the [integration contract](../../app/longevity-engine/README.md) before merging.
