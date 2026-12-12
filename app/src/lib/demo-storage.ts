import { useEffect, useRef, useState } from 'react'
import { demoBackendEnabled, openDemo, saveDemo } from './demo-api'
import { buildDemoState } from './seed'
import type { AppState } from './types'

type StorageStatus = 'local' | 'loading' | 'unavailable' | 'saving' | 'saved' | 'failed' | 'conflict'
interface Write {
  state: AppState
  id: string
}

export function useDemoStorage(state: AppState, restore: (state: AppState) => void, makeId: () => string) {
  const [status, setStatus] = useState<StorageStatus>(demoBackendEnabled ? 'loading' : 'local')
  const [revision, setRevision] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const persisted = useRef<AppState | null>(null)
  const pending = useRef<Write | null>(null)
  const currentRevision = useRef(0)
  const busy = useRef(false)

  useEffect(() => {
    if (status !== 'loading') return
    let cancelled = false
    openDemo(() => buildDemoState(new Date(), makeId), makeId()).then((result) => {
      if (cancelled) return
      persisted.current = result.state
      currentRevision.current = result.revision
      restore(result.state)
      setRevision(result.revision)
      setStatus('saved')
    }).catch(() => { if (!cancelled) setStatus('unavailable') })
    return () => { cancelled = true }
  }, [status, restore, makeId, attempt])

  useEffect(() => {
    if (status === 'local' || status === 'loading' || status === 'unavailable' || status === 'failed' || status === 'conflict' ||
        state === persisted.current || busy.current) return
    const timer = setTimeout(() => {
      const write = pending.current ?? { state, id: makeId() }
      pending.current = write
      busy.current = true
      setStatus('saving')
      saveDemo(write.state, currentRevision.current, write.id).then((next) => {
        pending.current = null
        persisted.current = write.state
        currentRevision.current = next
        setRevision(next)
        setStatus('saved')
      }).catch((error: unknown) => {
        const conflict = typeof error === 'object' && error && 'code' in error && error.code === 'PT409'
        setStatus(conflict ? 'conflict' : 'failed')
      }).finally(() => { busy.current = false })
    }, 140)
    return () => clearTimeout(timer)
  }, [state, status, revision, makeId, attempt])

  useEffect(() => {
    if (status === 'local' || status === 'loading' || status === 'unavailable' || state === persisted.current) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [state, status])

  const retry = () => {
    if (status === 'failed') setStatus('saving')
    if (status === 'unavailable') setStatus('loading')
    setAttempt((value) => value + 1)
  }

  const useLocal = (load: () => AppState) => {
    restore(load())
    setStatus('local')
  }

  return { status, revision, dirty: status !== 'local' && state !== persisted.current, retry, useLocal }
}
