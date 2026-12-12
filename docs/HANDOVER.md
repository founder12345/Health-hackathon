# Engineering handover

SIGNAL helps people keep a longitudinal record of symptoms and daily function for conversations with a healthcare professional. It targets people interested in tracking mobility and independence over time. Its differentiator is continuity across observations and follow-ups. This release candidate is for a fictional demo.

- **Frontend and AI:** Consume the shared snapshot for the dashboard, trend charts, body map and reports. The Edge Function uses the same engine and its bounded AI projection. See [engine](LONGEVITY_ENGINE.md) and [API](API.md).
- **Backend:** Maintain the authenticated anonymous demo boundary, preserve stable IDs and revision semantics, and validate ownership constraints before hosted use. See [database](DATABASE.md) and [security](SECURITY.md).
- **Product and research:** Use the [feature inventory](FEATURES.md), [judge Q&A](team/JUDGES.md) and [demo runbook](DEMO.md). Present live AI and reminders according to their verified status.
- **Team lead:** Review the [architecture](ARCHITECTURE.md), [checks](TESTING.md), [deployment gates](DEPLOYMENT.md) and [owner actions](ROADMAP.md). Keep the release on the integration branch until merge and publication are approved.

The review baseline was `f7f81ff` on `feat/signal-integration`, with `origin/main` at `b77cce5`. The prototype has 40 tracked TypeScript implementation files across the app, engine and summary function, and eight public engine functions. Élias at `44ad1ea` stays on the frontend branch; the prior engine branch at `d6c8272` remains intact. No source relocation was needed. Existing module boundaries, a verified release journey and a static backup support demo readiness; hosted service and clinical readiness remain separate gates.
