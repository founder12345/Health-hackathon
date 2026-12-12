# Security and medical boundaries

The repository is public. Use only fictional records. The browser receives a Supabase publishable or legacy anon key. Provider credentials belong in the Edge runtime. The app validates browser imports and database responses; RLS and authenticated ownership checks remain active in database demo mode. Keep session IDs, notes and credentials out of logs and examples.

The summary endpoint checks the caller and revision, bounds input, and only renders precomputed descriptive statements selected by the provider. Reports and status indicators represent patient reports. Missing information stays unknown. Simulated reminder timing carries no medical assurance.

For a hosted demo, confirm isolation and quotas in the approved project and recheck authentication with two independent sessions. Before any real use, complete clinical review and validation, define intended use, and obtain privacy, security and regulatory review, including consent, retention, access and incident response. See [release readiness](team/READINESS.md).
