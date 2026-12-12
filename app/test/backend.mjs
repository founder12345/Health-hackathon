import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { encodeDemo } from '../src/lib/demo-contract.ts'
import { buildDemoState } from '../src/lib/seed.ts'

const url = process.env.SIGNAL_TEST_SUPABASE_URL
const key = process.env.SIGNAL_TEST_SUPABASE_KEY
assert.ok(url && key, 'Point the test at a disposable Supabase project with anonymous sign-in enabled')
assert.ok(new URL(url).hostname === '127.0.0.1' || new URL(url).hostname === 'localhost', 'Use a local disposable project')
const client = () => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
async function createSession() {
  const api = client()
  const { data, error } = await api.auth.signInAnonymously()
  assert.equal(error, null)
  return { api, token: data.session.access_token }
}

const [a, b] = await Promise.all([createSession(), createSession()])
const fixture = encodeDemo(buildDemoState(new Date(), () => randomUUID()))
assert.equal((await a.api.rpc('read_signal_demo')).data, null)
assert.ok((await client().rpc('read_signal_demo')).error)
const writeId = randomUUID()
const payload = { expected_revision: 0, request_id: writeId, demo: fixture }
const first = await a.api.rpc('save_signal_demo', payload)
assert.equal(first.error, null)
assert.equal(first.data, 1)
assert.equal((await a.api.rpc('save_signal_demo', payload)).data, 1)
const stored = await a.api.rpc('read_signal_demo')
assert.equal(stored.error, null)
assert.equal(stored.data.observations.length, fixture.observations.length)
assert.equal(stored.data.follow_ups.length, fixture.follow_ups.length)
assert.equal(stored.data.checkins.length, fixture.checkins.length)
assert.equal((await b.api.from('health_observations').select('id').eq('id', fixture.observations[0].id)).data.length, 0)
assert.equal((await b.api.rpc('read_signal_demo')).data, null)
const other = encodeDemo(buildDemoState(new Date(), () => randomUUID()))
assert.equal((await b.api.rpc('save_signal_demo', { expected_revision: 0, request_id: randomUUID(), demo: other })).data, 1)
const stale = await a.api.rpc('save_signal_demo', { ...payload, request_id: randomUUID() })
assert.equal(stale.error.code, 'PT409')
const malformed = await a.api.rpc('save_signal_demo', {
  expected_revision: 1, request_id: randomUUID(),
  demo: { ...fixture, follow_ups: [{ ...fixture.follow_ups[0], id: 'malformed' }] },
})
assert.equal(malformed.error.code, '22P02')
assert.equal((await a.api.rpc('read_signal_demo')).data.observations.length, fixture.observations.length)
assert.equal((await a.api.rpc('read_signal_demo')).data.revision, 1)

const updated = {
  ...fixture,
  follow_ups: fixture.follow_ups.map((row) => row.status !== 'scheduled' ? row : ({
    ...row, status: 'completed', completed_at: new Date().toISOString(), progression: 'resolved',
  })),
}
const result = await a.api.rpc('save_signal_demo', { expected_revision: 1, request_id: randomUUID(), demo: updated })
assert.equal(result.data, 2)
const restored = await a.api.rpc('read_signal_demo')
assert.equal(restored.data.follow_ups.filter((row) => row.status === 'completed').length, updated.follow_ups.length)
const edge = `${url}/functions/v1/summarize`
assert.equal((await fetch(edge, { method: 'OPTIONS' })).status, 204)
assert.equal((await fetch(edge, { method: 'POST' })).status, 401)
assert.equal((await fetch(edge, {
  method: 'POST', headers: { authorization: `Bearer ${a.token}`, 'content-type': 'application/json' },
  body: JSON.stringify({ revision: 1 }),
})).status, 409)
assert.equal((await fetch(edge, {
  method: 'POST', headers: { authorization: `Bearer ${a.token}`, 'content-type': 'application/json' },
  body: JSON.stringify({ revision: 2 }),
})).status, 503)

const cleared = { ...updated, observations: [], notes: [], follow_ups: [], checkins: [], preventive: [], consultations: [], questions: [] }
assert.equal((await a.api.rpc('save_signal_demo', { expected_revision: 2, request_id: randomUUID(), demo: cleared })).data, 3)
assert.equal((await a.api.rpc('read_signal_demo')).data.observations.length, 0)
assert.equal((await b.api.rpc('read_signal_demo')).data.observations.length, other.observations.length)
console.log('Supabase checks passed: Auth, RLS isolation, revision checks, retries, follow-ups, scoped reset, and Edge fallback.')
