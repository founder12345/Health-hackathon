// Supabase Edge Function: descriptive health summary via an LLM.
// STATUS: scaffold for Member 3 (backend & AI). Not wired into the app yet;
// the app currently uses the deterministic engine in app/src/lib/insights.ts.
//
// Deploy:   supabase functions deploy summarize
// Secrets:  supabase secrets set ANTHROPIC_API_KEY=...   (never commit keys)
//
// The function reads ONLY the caller's own rows (RLS applies because we use
// the caller's JWT), and constrains the model to describe, never diagnose.

import { createClient } from 'jsr:@supabase/supabase-js@2'

const SYSTEM_PROMPT = `You summarise a person's SELF-REPORTED health observations for them.
Rules (mandatory):
- Describe only what the records say: counts, dates, reported intensity (0-10), reported effect on daily activities, follow-up outcomes.
- Never diagnose, name possible conditions, give probabilities, prescribe, or recommend treatment.
- Never claim causation from co-occurrence. Never say professional care is unnecessary.
- Never predict life expectancy, biological age or disease risk. Never invent references.
- Where a concern recurs, worsens or affects daily life, you may say the history "may be useful to discuss with a healthcare professional".
- Plain, calm language. 3-6 short sentences. Return JSON: {"summary": string, "questions": string[]}`

Deno.serve(async (req) => {
  const auth = req.headers.get('Authorization')
  if (!auth) return new Response('Unauthorized', { status: 401 })

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
  })

  const { data: userData } = await supabase.auth.getUser()
  if (!userData?.user) return new Response('Unauthorized', { status: 401 })

  const since = new Date(Date.now() - 90 * 86_400_000).toISOString()
  const [{ data: observations, error: e1 }, { data: followUps, error: e2 }] = await Promise.all([
    supabase.from('health_observations').select('id, body_region_id, side, sensation, reported_intensity, functional_impact, status, created_at').gte('created_at', since),
    supabase.from('follow_ups').select('observation_id, completed_at, reported_intensity, progression, functional_impact').eq('status', 'completed').gte('completed_at', since),
  ])
  if (e1 || e2) return new Response(JSON.stringify({ error: 'read_failed' }), { status: 500 })
  if (!observations?.length) return Response.json({ summary: 'No observations recorded in the last 90 days.', questions: [] })

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': Deno.env.get('ANTHROPIC_API_KEY')!,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-haiku-5-5',
      max_tokens: 600,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: JSON.stringify({ observations, followUps }) }],
    }),
  })
  if (!res.ok) return new Response(JSON.stringify({ error: 'llm_failed' }), { status: 502 })
  const body = await res.json()
  const text: string = body?.content?.[0]?.text ?? '{}'

  let parsed: { summary?: string; questions?: string[] }
  try {
    parsed = JSON.parse(text)
  } catch {
    parsed = { summary: text, questions: [] }
  }

  await supabase.from('health_summaries').insert({
    user_id: userData.user.id,
    summary_text: parsed.summary ?? '',
    observation_references: observations.map((o) => o.id),
  })

  return Response.json(parsed)
})
