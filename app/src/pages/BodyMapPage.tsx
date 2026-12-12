import { List, PersonStanding, Plus, RefreshCcw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BodyFigure, useRegionStatus } from '../components/BodyFigure'
import { CheckInFlow } from '../components/CheckInFlow'
import { ObservationDetail, ObservationRow } from '../components/Observation'
import { Button, Card, cx, Empty, Modal, PageHeader, STATUS_META, StatusPill } from '../components/ui'
import { discomfortText } from '../lib/longitudinal'
import { REGIONS, regionById } from '../lib/regions'
import { useStore } from '../lib/store'
import type { BodyView, HealthObservation, ObservationStatus, Side } from '../lib/types'

export function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-navy-500">
      {(Object.keys(STATUS_META) as ObservationStatus[]).map((s) => (
        <span key={s} className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_META[s].fill, boxShadow: `inset 0 0 0 1px ${STATUS_META[s].stroke}` }} />
          {STATUS_META[s].label}
        </span>
      ))}
      <span className="text-navy-400">Colours show your reported progress, not medical severity.</span>
    </div>
  )
}

export function BodyMapPage() {
  const { snapshot, mappedObservations } = useStore()
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState<BodyView>(params.get('view') === 'front' ? 'front' : 'back')
  const [mode, setMode] = useState<'map' | 'list'>('map')
  const [selected, setSelected] = useState<{ regionId: string; side: Side } | null>(REGIONS.some((region) => region.id === params.get('region')) ? { regionId: params.get('region')!, side: params.get('side') === 'left' ? 'left' : params.get('side') === 'right' ? 'right' : 'center' } : null)
  const [checkIn, setCheckIn] = useState(false)
  const [detail, setDetail] = useState<HealthObservation | null>(null)
  const status = useRegionStatus(mappedObservations)

  useEffect(() => {
    if (params.get('new') === '1' && selected) setCheckIn(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const select = (regionId: string, side: Side) => {
    setSelected({ regionId, side })
    setParams({ region: regionId, view, side }, { replace: true })
  }

  const regionObs = useMemo(
    () => (selected ? mappedObservations.filter((o) => o.regionId === selected.regionId && (selected.side === 'center' || o.side === selected.side || o.side === 'both' || o.side === 'center')).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : []),
    [mappedObservations, selected],
  )
  const region = selected ? regionById(selected.regionId) : null
  const regionIds = new Set(regionObs.map((row) => row.id))
  const patterns = snapshot.recurring.filter((row) => row.bodyRegion === region?.id && row.observationIds.every((id) => regionIds.has(id)))

  return (
    <div>
      <PageHeader
        title="Body Map"
        subtitle="Select where you notice something. Each region keeps its own history."
        action={
          <div className="flex rounded-lg border border-line bg-surface p-1" role="tablist" aria-label="Display mode">
            <button role="tab" aria-selected={mode === 'map'} onClick={() => setMode('map')} className={cx('flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium', mode === 'map' ? 'bg-navy-900 text-white' : 'text-navy-500')}>
              <PersonStanding size={15} /> Map
            </button>
            <button role="tab" aria-selected={mode === 'list'} onClick={() => setMode('list')} className={cx('flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium', mode === 'list' ? 'bg-navy-900 text-white' : 'text-navy-500')}>
              <List size={15} /> List
            </button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <Card className="relative overflow-hidden p-4 sm:p-6">
          {mode === 'map' ? (
            <>
              <div className="flex items-center justify-between">
                <div className="flex rounded-lg bg-canvas p-1 ring-1 ring-line">
                  {(['front', 'back'] as BodyView[]).map((v) => (
                    <button
                      key={v}
                      onClick={() => setView(v)}
                      aria-pressed={view === v}
                      className={cx('rounded-md px-4 py-1.5 text-[13px] font-medium capitalize', view === v ? 'bg-surface text-navy-900 shadow-soft' : 'text-navy-500')}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                <button onClick={() => setView(view === 'front' ? 'back' : 'front')} className="flex items-center gap-1.5 text-[12px] font-medium text-navy-500 hover:text-navy-900">
                  <RefreshCcw size={13} /> Turn around
                </button>
              </div>
              <div className="mx-auto mt-2 flex max-w-[360px] justify-center">
                <BodyFigure key={view} view={view} status={status} selected={selected} onSelect={select} className="animate-fade-up h-[440px] w-full max-w-[300px] sm:h-[600px]" />
              </div>
              <Legend />
            </>
          ) : (
            <RegionList status={status} selected={selected?.regionId} onSelect={(id) => select(id, 'center')} />
          )}
        </Card>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <Card className="p-5">
            {!region ? (
              <Empty
                icon={<PersonStanding size={32} strokeWidth={1.5} />}
                title="Select a body region"
                body="Tap a region on the map, or switch to list view. You'll see its history and can add a new observation."
              />
            ) : (
              <div className="animate-fade-up" key={region.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-navy-400">Region</p>
                    <h2 className="mt-0.5 text-xl font-semibold tracking-tight">
                      {selected && selected.side !== 'center' && region.bilateral ? `${selected.side === 'left' ? 'Left' : 'Right'} ${region.single ?? region.name.toLowerCase()}` : region.name}
                    </h2>
                  </div>
                  {status[region.id] && <StatusPill status={status[region.id]!} />}
                </div>

                {patterns.map((pattern) => <p key={pattern.symptom} className="mt-3 rounded-xl bg-canvas p-3.5 text-[13px] leading-relaxed text-navy-700">{pattern.observationCount} records of {pattern.symptom.toLowerCase()}. {discomfortText(pattern.discomfort)}</p>)}

                <Button variant="primary" className="mt-4 w-full" size="lg" onClick={() => setCheckIn(true)}>
                  <Plus size={18} /> Add observation
                </Button>

                <div className="mt-5">
                  <p className="mb-1 text-[13px] font-medium text-navy-700">
                    History <span className="text-navy-400">· {regionObs.length}</span>
                  </p>
                  {regionObs.length === 0 ? (
                    <p className="py-4 text-[13px] text-navy-500">Nothing recorded here yet.</p>
                  ) : (
                    <div className="-mx-3">
                      {regionObs.map((o) => (
                        <ObservationRow key={o.id} o={o} onOpen={() => setDetail(o)} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>

      <Modal open={checkIn && !!selected} onClose={() => setCheckIn(false)} title={`New observation · ${region?.name ?? ''}`}>
        {selected && <CheckInFlow regionId={selected.regionId} initialSide={selected.side} onDone={() => setCheckIn(false)} onCancel={() => setCheckIn(false)} />}
      </Modal>
      <ObservationDetail observation={detail} onClose={() => setDetail(null)} />
    </div>
  )
}

function RegionList({ status, selected, onSelect }: { status: Record<string, ObservationStatus>; selected?: string; onSelect: (id: string) => void }) {
  const groups = [
    { id: 'head-neck', label: 'Head & neck' },
    { id: 'upper-limb', label: 'Shoulders & arms' },
    { id: 'torso', label: 'Torso' },
    { id: 'lower-limb', label: 'Hips & legs' },
  ] as const
  return (
    <div className="space-y-5">
      <p className="text-[13px] text-navy-500">Text-based alternative to the body map.</p>
      {groups.map((g) => (
        <div key={g.id}>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-navy-400">{g.label}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {REGIONS.filter((r) => r.category === g.id).map((r) => (
              <button
                key={r.id}
                onClick={() => onSelect(r.id)}
                aria-pressed={selected === r.id}
                className={cx('flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-[14px] transition-colors', selected === r.id ? 'border-navy-900 ring-1 ring-navy-900' : 'border-line hover:border-line-strong')}
              >
                {r.name}
                {status[r.id] ? <StatusPill status={status[r.id]} /> : <span className="text-[12px] text-navy-300">—</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
