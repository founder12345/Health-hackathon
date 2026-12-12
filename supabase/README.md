# SIGNAL demo backend

The existing schema remains the source of truth for observations, notes, follow-ups, functional check-ins, preventive actions, and consultations. The integration migration adds explicit status/cancellation timestamps, same-owner references for observation notes and follow-ups, and two small demo RPCs over those tables.

## Local setup

With the Supabase CLI and Docker, run `supabase start` from the repository root. The local configuration enables anonymous sign-in and applies the migrations. Use `supabase status` for the local URL and publishable or legacy anon key. Start the existing summary function with `supabase functions serve summarize` if it is not already served by the stack. Configure the app using [the app README](../app/README.md).

For a hosted demonstration, use a dedicated Supabase project approved by the team. Apply the migrations, enable anonymous sign-in for that demo project, and configure the public project URL/key in the frontend. The browser only needs the publishable or legacy anon key. Any provider credentials belong in the Edge Function secrets.

## Persistence and access

The app creates a dedicated anonymous session and writes normalized fictional demo rows in a single transaction using the existing RLS-protected tables. Each save requires the expected revision and a unique request ID. A retry of the latest successful request returns its recorded revision only when the expected revision and payload match. A stale revision returns an HTTP 409 conflict and leaves stored records intact. Resets only affect the demo session making the request. The backend refuses to initialize a demo over existing records owned by that identity.

The new composite foreign keys protect new or changed notes and follow-ups. For an existing environment, the database owner should verify the legacy rows before validating those constraints. The snapshot RPC fits the small hackathon fixture and caps collection sizes and payload bytes. Its access checks use the authenticated caller's identity and anonymous-session claim. Demo data remains fictional in both storage modes.

## Summary service

The existing `summarize` Edge Function verifies the user's token with Supabase Auth, reads that session's current revision under RLS, and computes the shared longitudinal context. The optional provider selects from a catalog of statements built from those calculations. The response renders the selected verified statements. The client handles an unavailable provider or unexpected response by displaying a labeled deterministic summary.

The server requires `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` for live AI. See [the server environment example](functions/.env.example). Never add those to frontend settings. The app sends only the saved revision to the function. The summary request does not accept a client-supplied patient history or clinical instruction.
