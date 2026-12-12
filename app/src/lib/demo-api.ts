import type { SupabaseClient } from '@supabase/supabase-js'
import { decodeDemo, encodeDemo } from './demo-contract'
import type { AppState } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
export const demoBackendEnabled = import.meta.env.VITE_SIGNAL_SUPABASE_DEMO === 'true'
export const aiEnabled = import.meta.env.VITE_SIGNAL_AI === 'true'

let client: Promise<SupabaseClient> | undefined
async function backend() {
  if (!demoBackendEnabled || !url || !key || !/^(?:sb_publishable_|eyJ)/.test(key)) {
    throw new Error('Demo backend configuration is incomplete')
  }
  client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url, key, {
    auth: { storageKey: 'signal-fictional-demo-auth', detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: init?.signal
      ? AbortSignal.any([init.signal, AbortSignal.timeout(10000)]) : AbortSignal.timeout(10000) }) },
  })).catch((error: unknown) => {
    client = undefined
    throw error
  })
  return client
}

export async function saveDemo(state: AppState, revision: number, requestId: string) {
  const { data, error } = await (await backend()).rpc('save_signal_demo', {
    expected_revision: revision, request_id: requestId, demo: encodeDemo(state),
  })
  if (error || !Number.isInteger(data)) throw error ?? new Error('Unexpected save response')
  return data as number
}

async function readDemo() {
  const { data, error } = await (await backend()).rpc('read_signal_demo')
  if (error) throw error
  return data === null ? null : decodeDemo(data)
}

let opening: Promise<ReturnType<typeof decodeDemo>> | undefined
export function openDemo(createState: () => AppState, requestId: string) {
  opening ??= (async () => {
    const api = await backend()
    const { data: { session }, error } = await api.auth.getSession()
    if (error) throw error
    if (!session) {
      const result = await api.auth.signInAnonymously()
      if (result.error) throw result.error
    }
    const existing = await readDemo()
    if (existing) return existing
    const state = createState()
    try {
      return { revision: await saveDemo(state, 0, requestId), state }
    } catch (error) {
      const initialized = await readDemo()
      if (initialized) return initialized
      throw error
    }
  })().finally(() => { opening = undefined })
  return opening
}

let cachedSummary: { key: string; result: Promise<string> } | undefined

export async function requestAISummary(revision: number) {
  const api = await backend()
  const { data: { session }, error: sessionError } = await api.auth.getSession()
  if (sessionError || !session) throw new Error('AI summary unavailable')
  const key = `${session.user.id}:${revision}`
  if (cachedSummary?.key === key) return cachedSummary.result

  const result = api.functions.invoke('summarize', { body: { revision } }).then(({ data, error }) => {
    if (error || data?.source !== 'ai' || data?.revision !== revision || typeof data?.summary !== 'string' || !data.summary.trim()) {
      throw new Error('AI summary unavailable')
    }
    return data.summary as string
  }).catch((error: unknown) => {
    if (cachedSummary?.result === result) cachedSummary = undefined
    throw error
  })
  cachedSummary = { key, result }
  return result
}
