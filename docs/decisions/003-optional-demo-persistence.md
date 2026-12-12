# 003 — Optional Supabase persistence for the fictional demo

**Context.** The MVP includes a working browser store, a normalized Supabase schema, and an Edge Function. The team needs a reliable offline demo as well as an end-to-end database path.

**Decision.** Keep the MVP store and reminder workflow. Feed its domain records into the shared longevity engine through one adapter. Offer a dedicated anonymous Supabase demo session as an opt-in mode. A revision-checked transaction stores the same normalized tables and scopes changes to the caller. The existing summary function authenticates the caller, fetches the saved revision, and lets the provider select statements that the engine computed.

**Consequences.** Both modes reuse React screens and calculations. The browser demo can run without external services. The database mode persists across refreshes and detects writes from a stale tab. A hosted demo needs a dedicated project and, for provider-selected summaries, server-side secrets. Notifications use the simulated in-app clock.
