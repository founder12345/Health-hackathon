import { Info, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { aiEnabled, requestAISummary } from '../lib/demo-api'
import { summaryFor } from '../lib/longitudinal'
import { regionById } from '../lib/regions'
import { useStore } from '../lib/store'
import { Button, Card } from './ui'

/** Descriptive health intelligence. Every sentence is traceable to user records. */
export function SummaryCard({ full = false }: { full?: boolean }) {
  const { snapshot, storage } = useStore()
  const s = useMemo(() => summaryFor(snapshot), [snapshot])
  const [request, setRequest] = useState(0)
  const [response, setResponse] = useState<{ revision: number; request: number; summary: string | null }>()
  const canRequest = aiEnabled && storage.status !== 'local'
  useEffect(() => {
    if (!request || !canRequest || storage.status !== 'saved' || storage.dirty) return
    const controller = new AbortController()
    requestAISummary(storage.revision, controller.signal).then(
      (summary) => { if (!controller.signal.aborted) setResponse({ revision: storage.revision, request, summary }) },
      () => { if (!controller.signal.aborted) setResponse({ revision: storage.revision, request, summary: null }) },
    )
    return () => controller.abort()
  }, [request, canRequest, storage.status, storage.dirty, storage.revision])
  const current = !storage.dirty && response?.revision === storage.revision && response.request === request ? response : undefined
  const aiSummary = canRequest ? current?.summary : null
  const status = aiSummary ? 'AI-selected summary' : !canRequest || current?.summary === null
    ? 'AI unavailable · Descriptive summary'
    : request && (storage.status === 'saving' || storage.status === 'saved') ? 'Updating AI summary… · Descriptive summary shown'
    : 'Descriptive summary'
  const patterns = full ? s.patterns : s.patterns.slice(0, 2)
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-100 text-teal-700">
            <Sparkles size={15} />
          </span>
          <div>
            <h2 className="text-[15px] font-semibold">Health intelligence</h2>
            <p className="text-[12px] text-navy-400">Based on {s.sourceCount} records you created</p>
          </div>
        </div>
        {!full && (
          <Link to="/reports" className="text-[13px] font-medium text-teal-600 hover:text-teal-700">
            Full summary →
          </Link>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-[12px] font-medium text-navy-500">{status}</p>
        {canRequest && (!request || current?.summary === null) && (
          <Button size="sm" onClick={() => setRequest((value) => value + 1)} disabled={storage.dirty}>Generate AI summary</Button>
        )}
      </div>
      <p className="mt-2 text-[15px] leading-relaxed text-navy-900">{aiSummary ?? s.overview}</p>

      {patterns.length > 0 && (
        <ul className="mt-4 space-y-3">
          {patterns.map((p) => (
            <li key={JSON.stringify([p.regionId, p.symptom])} className="rounded-xl bg-canvas p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-navy-400">{regionById(p.regionId).name} · {p.symptom}</p>
              <p className="mt-1 text-[14px] leading-relaxed text-navy-900">{p.sentence}</p>
            </li>
          ))}
        </ul>
      )}

      {full && s.functional.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-[13px] font-medium text-navy-700">Everyday functioning</p>
          <ul className="list-disc space-y-1 pl-5 text-[14px] text-navy-900">
            {s.functional.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      )}
      {full && s.missing.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-[13px] font-medium text-navy-700">Missing information</p>
          <ul className="list-disc space-y-1 pl-5 text-[14px] text-navy-700">
            {s.missing.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-5 flex gap-2 border-t border-line pt-3 text-[12px] leading-relaxed text-navy-400">
        <Info size={14} className="mt-0.5 shrink-0" />
        This describes what you recorded. It isn't a diagnosis and doesn't show cause and effect. Discuss persistent or worrying symptoms with a healthcare professional.
      </p>
    </Card>
  )
}
