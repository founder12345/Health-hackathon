# supabase/
- `migrations/` — SQL schema + RLS
- `functions/` — Edge Functions (LLM calls, keys server-side)

## Contents
- `migrations/0001_init.sql` — all tables from brief §12, RLS on every user-owned table, body regions seeded
- `functions/summarize/` — LLM summary scaffold (describe, never diagnose); needs `ANTHROPIC_API_KEY` secret
