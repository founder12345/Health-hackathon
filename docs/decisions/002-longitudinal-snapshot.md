# 002 — Shared longitudinal snapshot

**Context.** Timeline, body map, analytics, reporting, and server-side AI all need the same cutoff, deduplication rules, and status history. The upstream app and schema are still being developed.

**Decision.** Build a single typed snapshot from profile-scoped records. The snapshot normalizes observation history once, then reuses that history for the dashboard, anatomy indicators, timeline, and report. The AI projection uses precomputed results, bounded excerpts, and source references.

**Consequences.** Consumers share the same calculations and can integrate against the fictional fixtures while adapters are developed. The app owns presentation and access control. The backend owns persistence and reminders. The AI layer owns explanatory text. The [handover](../../app/longevity-engine/README.md) records format assumptions and the remaining cross-team checks.
