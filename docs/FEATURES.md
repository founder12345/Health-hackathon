# Feature inventory

Ownership uses the [existing team roles](team/ROLES.md). The [readiness report](team/READINESS.md) holds the detailed verification and hosting gates.

| Feature | Status | Owner and working source | Dependency or remaining requirement |
| --- | --- | --- | --- |
| Body map and questionnaire | WORKING AND TESTED | Frontend · `BodyFigure.tsx`, `CheckInFlow.tsx` | Store and region mapping. Clinical review before real use |
| Observation persistence and authentication | WORKING AND TESTED | Backend · `demo-api.ts`, migrations | Browser storage or anonymous Supabase session. Hosted configuration pending |
| Timeline, recurrence and discomfort | WORKING AND TESTED | Integration · `Timeline.tsx`, engine history | Canonical region IDs and timestamped records |
| Functional tracking and dashboard | WORKING AND TESTED | Integration · `FunctionalDashboard.tsx`, engine analytics | Recorded ratings and explicit time buckets |
| AI summaries | PARTIALLY WORKING | Backend and AI · `SummaryCard.tsx`, `summarize/index.ts` | Descriptive fallback tested. Live hosted provider pending |
| Follow-up recording | WORKING AND TESTED | Integration · `FollowUps.tsx`, engine follow-ups | Store and observation link |
| Reminder delivery | SIMULATED | Integration · `FollowUps.tsx`, demo clock | External delivery not implemented |
| Preventive care organization | WORKING AND TESTED | Integration · `PreventiveCare.tsx`, analytics | Completed actions use recorded completion dates |
| Consultation reports | WORKING AND TESTED | Integration · `Reports.tsx`, engine report | Browser print and patient-report labeling |
| Demo access controls and privacy | WORKING AND TESTED | Backend · RLS and validation | Local isolation verified. Real-patient controls require separate review |
| Synthetic demonstration | WORKING AND TESTED | Product and integration · `seed.ts`, `docs/DEMO.md` | Restore fictional seed before the session |
| Élias assistant | BLOCKED | Frontend · separate branch | Shared mount, authorization and safety contract pending |
| Public deployment | BLOCKED | Team lead and backend · `docs/DEPLOYMENT.md` | Approval, target and hosted smoke test pending |
