import { Info, Sparkles } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { generateSummary } from '../lib/insights'
import { regionById } from '../lib/regions'
import { useStore } from '../lib/store'
import { Card } from './ui'

/** Descriptive health intelligence. Every sentence is traceable to user records. */
export function SummaryCard({ full = false }: { full?: boolean }) {
  const { state, now } = useStore()
  const s = useMemo(() => generateSummary(state, now), [state, now])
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

      <p className="mt-4 text-[15px] leading-relaxed text-navy-900">{s.overview}</p>

      {patterns.length > 0 && (
        <ul className="mt-4 space-y-3">
          {patterns.map((p) => (
            <li key={p.regionId} className="rounded-xl bg-canvas p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-navy-400">{regionById(p.regionId).name}</p>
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
