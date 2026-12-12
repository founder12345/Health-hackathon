# SIGNAL technical overview for judges

**What did we build?** SIGNAL records fictional, patient-reported observations on a React and TypeScript body map and connects them to a timeline, functional dashboard, follow-ups, and a printable consultation report. The browser demo runs with local storage. An optional Supabase mode uses authenticated, owner-scoped database records.

**How does AI work?** The shared engine calculates counts, trends, follow-up comparisons, and missingness. The server verifies the demo session and revision, then lets the optional provider select statements already computed from those records. Live provider access requires hosted configuration.

**How are calculations checked?** One typed snapshot feeds the dashboard, timeline, summary, and report. Tests cover record normalization, conflicts, dates, duplicates, insufficient data, and the complete browser journey. Missing ratings do not become zero.

**What if AI fails?** A labeled deterministic description uses the same recorded observations. If the database fails, the browser demo provides an isolated fictional session.

**How is this different from a symptom checker?** It keeps a dated record across visits and presents self-reported changes and follow-ups for conversation with a professional. Reminder delivery in the demo is simulated.

**How would this scale?** Preserve the deterministic calculation layer and profile isolation, then measure query and request volumes, page large histories, and set project-level quotas before opening access.

**What would real medical use require?** Clinical review and validation, an intended-use and regulatory assessment, privacy and security evaluations, and consent, retention, access and incident-response processes. The competition prototype uses fictional data and makes no diagnostic or treatment decisions.
