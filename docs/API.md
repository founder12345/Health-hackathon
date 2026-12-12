# API and integration contracts

For Supabase calls, use the project publishable key and the signed-in anonymous demo user's access token. The RPCs and the Edge Function depend on Supabase Auth and ownership enforcement in PostgreSQL. All examples are for fictional sessions.

| Interface | Request | Result and validation |
| --- | --- | --- |
| `POST /rest/v1/rpc/read_signal_demo` | `{}` | Returns the caller's normalized snapshot plus revision, or null before initialization. Denied without an eligible session. |
| `POST /rest/v1/rpc/save_signal_demo` | `{expected_revision, request_id, demo}` | Returns the saved integer revision. The UUID request ID binds an exact replay of the revision and payload. Invalid schema, size or references are rejected atomically; conflicts return 409 and leave records intact. Ineligible or unrelated pre-existing profiles are denied. |
| `POST /functions/v1/summarize` | `{"revision":1}` | Returns `{source:"ai",revision,summary}` when the configured provider selects valid statement IDs. The body accepts one positive safe integer and is capped at 1 KiB. Errors include 400 invalid revision, 401 unauthorized, 405 invalid method, 409 changed revision and 503 unavailable. OPTIONS supports browser preflight. |

```ts
const { data: snapshot, error } = await supabase.rpc('read_signal_demo')
if (error) throw error
if (snapshot) await supabase.functions.invoke('summarize', {
  body: { revision: snapshot.revision },
})
```

For writes, use `encodeDemo(state)` from `app/src/lib/demo-contract.ts` as `demo`, the last acknowledged revision and a UUID. First initialization uses revision zero. Preserve the same request ID and payload for a retry of the same save. The client decodes snake_case collections into the camelCase UI model and validates nested records. Do not send raw patient history or clinical instructions to the summary endpoint.

See [engine interfaces](LONGEVITY_ENGINE.md) for the eight in-process functions. They receive caller-supplied records and have no network authentication dependency. API and engine errors use different contracts; translate them at the app boundary.
