# Database schema

The [Supabase runbook](../supabase/README.md) describes setup, isolation and revision semantics. The [initial migration](../supabase/migrations/0001_init.sql) defines the schema; the [persistence migration](../supabase/migrations/20261212102733_signal_demo_persistence.sql) defines the current demo RPCs and ownership constraints.

- Supabase Auth users own profiles and user-scoped medical-demo rows. Profiles carry demo revision and idempotency metadata.
- Body regions are reference records. Health observations reference a region and an owner. Observation notes and follow-ups reference their parent observation, with same-owner constraints for new or changed rows.
- Functional check-ins, preventive actions and consultations are owner-scoped. Consultation observation references are checked against the submitted observation set. The initial schema defines `health_summaries`; the current summary path reads the demo snapshot and returns text through the Edge Function.
- The save RPC updates a normalized snapshot in one transaction. Validation and RLS still apply when replaying writes. The backend owner should review legacy rows before validating the new foreign keys in an existing project.
