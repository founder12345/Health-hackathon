// SIGNAL body map (SVG, front/back, 16 regions). Contract: docs/team/INTEGRATION.md.
import { useMemo } from 'react'
import { regionById } from '../lib/regions'
import type { BodyView, HealthObservation, ObservationStatus, Side } from '../lib/types'
import { STATUS_META } from './ui'

// Each shape is drawn on the viewer's LEFT half (x < 100). Bilateral shapes are
// mirrored. In the FRONT view, the viewer's left is the person's RIGHT side.
interface Shape {
  regionId: string
  d: string
  bilateral: boolean
  views: BodyView[]
}

const SHAPES: Shape[] = [
  { regionId: 'head', bilateral: false, views: ['front', 'back'], d: 'M100 10c13.5 0 22 10.5 22 25.5 0 9-3 16.5-7.5 21.5-3.8 4.2-9 6.5-14.5 6.5s-10.7-2.3-14.5-6.5C81 52 78 44.5 78 35.5 78 20.5 86.5 10 100 10z' },
  { regionId: 'neck', bilateral: false, views: ['front', 'back'], d: 'M90 60c3 3 6.5 4.5 10 4.5s7-1.5 10-4.5l1.5 13c-3.5 2.5-7.5 3.5-11.5 3.5s-8-1-11.5-3.5z' },
  { regionId: 'shoulders', bilateral: true, views: ['front', 'back'], d: 'M86 76.5c-7.5 1.5-15 3.5-20 7-5 3.5-7.5 9-8 15.5l14 2.5c1-5.5 3-10 6.5-13.5 3-3 6-5 8.5-6z' },
  { regionId: 'chest', bilateral: false, views: ['front'], d: 'M88 78.5c4 1.5 8 2 12 2s8-.5 12-2c3 1.5 6 3.5 8.5 6.5 3 3.5 4.5 8 5 13l-1 31H75.5l-1-31c.5-5 2-9.5 5-13 2.5-3 5.5-5 8.5-6.5z' },
  { regionId: 'abdomen', bilateral: false, views: ['front'], d: 'M75.5 132h49l-.5 14c-.5 9 .5 18 2 26.5H74c1.5-8.5 2.5-17.5 2-26.5z' },
  { regionId: 'upper-back', bilateral: false, views: ['back'], d: 'M88 78.5c4 1.5 8 2 12 2s8-.5 12-2c3 1.5 6 3.5 8.5 6.5 3 3.5 4.5 8 5 13l-.5 36h-50l-.5-36c.5-5 2-9.5 5-13 2.5-3 5.5-5 8.5-6.5z' },
  { regionId: 'lower-back', bilateral: false, views: ['back'], d: 'M75.5 137h49c-.5 12 0 24 2 35.5H74c2-11.5 2.5-23.5 1.5-35.5z' },
  { regionId: 'arms', bilateral: true, views: ['front', 'back'], d: 'M57.5 102.5l14.2 2.5c-1 8.5-2.5 17-4.5 25.5l-1.7 8.5-13.5-2c.5-6.5 1.5-13 2.5-19 1-5.5 2-10.5 3-15.5z' },
  { regionId: 'elbows', bilateral: true, views: ['front', 'back'], d: 'M51.5 140l13.6 2-1.6 10.5-13.6-1.8z' },
  { regionId: 'arms', bilateral: true, views: ['front', 'back'], d: 'M49.5 154.5l13.5 1.8c-1 7-2.5 14-4.5 21l-3.5 14.5-11-1.3c.5-6 1.5-12 2.5-18 1-6 2-12 3-18z' },
  { regionId: 'wrists-hands', bilateral: true, views: ['front', 'back'], d: 'M43.5 194l11 1.4c.5 3 1 6 .5 9-.5 4 0 8-.5 12-.5 3.5-2.5 6.5-5.5 7-3.5.5-6.5-1.5-7.5-5-1.5-4.5-1.5-9-1-13.5.5-3.5 1.5-7 3-10.9z' },
  { regionId: 'hips', bilateral: true, views: ['front', 'back'], d: 'M74 176.5h25V206l-11 3.5-14.5-3c-1-5-1-10 0-15 .5-5 .5-10 .5-15z' },
  { regionId: 'thighs', bilateral: true, views: ['front', 'back'], d: 'M73.5 210.5l14.5 3 11-3.5c.5 10 0 20-1 30l-3 29H78.5c-2-10-3.5-20-4.5-30s-1-19 -.5-28.5z' },
  { regionId: 'knees', bilateral: true, views: ['front', 'back'], d: 'M78.5 273h16.5l-.5 7c-.3 4 0 7.5.5 11.5H79.5c-.5-4-.5-8-1-12z' },
  { regionId: 'calves', bilateral: true, views: ['front', 'back'], d: 'M79.5 295.5H95c.5 8 .5 16-.5 24-1 9.5-2.5 19-3.5 28.5h-8.5c-1.5-9-2.5-18-3.5-27-1-8.5-1-17 .5-25.5z' },
  { regionId: 'ankles', bilateral: true, views: ['front', 'back'], d: 'M82.5 352H91l.5 11h-9.5z' },
  { regionId: 'feet', bilateral: true, views: ['front', 'back'], d: 'M82 367h9.5c1 3 1.5 6.5 1 10 0 2.5-1.5 4-4 4.5-4 .5-8.5 0-12-1.5-2-1-2-3 0-4.5 2.5-2 4.5-5 5.5-8.5z' },
]

const MIRROR = 'matrix(-1 0 0 1 200 0)'

export type RegionStatusMap = Record<string, ObservationStatus | undefined>

/** Aggregates observations into a per-region (and per-side) display status. */
export function useRegionStatus(observations: HealthObservation[]) {
  return useMemo(() => {
    const rank: Record<ObservationStatus, number> = { active: 3, improving: 2, resolved: 1 }
    const map: Record<string, ObservationStatus> = {}
    const put = (key: string, s: ObservationStatus) => {
      if (!map[key] || rank[s] > rank[map[key]]) map[key] = s
    }
    for (const o of observations) {
      put(o.regionId, o.status)
      if (o.side === 'left' || o.side === 'both') put(`${o.regionId}:left`, o.status)
      if (o.side === 'right' || o.side === 'both') put(`${o.regionId}:right`, o.status)
      if (o.side === 'center') {
        put(`${o.regionId}:left`, o.status)
        put(`${o.regionId}:right`, o.status)
      }
    }
    return map
  }, [observations])
}

export function BodyMapLegend() {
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

interface Props {
  view: BodyView
  status: Record<string, ObservationStatus>
  selected?: { regionId: string; side?: Side } | null
  onSelect?: (regionId: string, side: Side) => void
  compact?: boolean
  className?: string
}

export function BodyFigure({ view, status, selected, onSelect, compact, className }: Props) {
  const interactive = !!onSelect

  const renderShape = (s: Shape, i: number, mirrored: boolean) => {
    // Front: viewer-left = person's right. Back: viewer-left = person's left.
    const viewerLeft = !mirrored
    const side: Side = !s.bilateral ? 'center' : view === 'front' ? (viewerLeft ? 'right' : 'left') : viewerLeft ? 'left' : 'right'
    const key = s.bilateral ? `${s.regionId}:${side}` : s.regionId
    const st = status[key]
    const meta = st ? STATUS_META[st] : null
    const isSel = selected?.regionId === s.regionId && (!s.bilateral || !selected.side || selected.side === side || selected.side === 'both')
    const region = regionById(s.regionId)
    const label = `${s.bilateral ? `${side === 'left' ? 'Left' : 'Right'} ${region.single ?? region.name.toLowerCase()}` : region.name}${st ? `, ${STATUS_META[st].label.toLowerCase()} observation` : ''}`
    return (
      <path
        key={`${i}-${mirrored ? 'm' : 'o'}`}
        d={s.d}
        transform={mirrored ? MIRROR : undefined}
        className="region-shape"
        fill={isSel ? '#14213d' : meta ? meta.fill : '#e9e7e1'}
        stroke={isSel ? '#14213d' : meta ? meta.stroke : '#d3cfc5'}
        strokeWidth={isSel ? 1.6 : 1}
        strokeLinejoin="round"
        opacity={meta && st === 'resolved' && !isSel ? 0.85 : 1}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : -1}
        aria-label={interactive ? label : undefined}
        aria-pressed={interactive ? isSel : undefined}
        onClick={interactive ? () => onSelect!(s.regionId, side) : undefined}
        onKeyDown={
          interactive
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelect!(s.regionId, side)
                }
              }
            : undefined
        }
        onMouseEnter={(e) => interactive && !isSel && (e.currentTarget.style.fill = meta ? meta.stroke : '#cfe7e3')}
        onMouseLeave={(e) => interactive && (e.currentTarget.style.fill = '')}
        style={{ pointerEvents: interactive ? 'auto' : 'none' }}
      >
        <title>{label}</title>
      </path>
    )
  }

  const shapes = SHAPES.filter((s) => s.views.includes(view))

  return (
    <svg
      viewBox="20 2 160 386"
      className={className}
      role={interactive ? 'group' : 'img'}
      aria-label={`${view === 'front' ? 'Front' : 'Back'} view of the body`}
    >
      {/* soft floor shadow */}
      <ellipse cx="100" cy="383" rx="40" ry="4" fill="#14213d" opacity="0.05" />
      {shapes.map((s, i) => renderShape(s, i, false))}
      {shapes.filter((s) => s.bilateral).map((s, i) => renderShape(s, i, true))}
      {view === 'back' && !compact && (
        <path d="M100 82v88" stroke="#14213d" strokeOpacity="0.12" strokeWidth="1" strokeDasharray="2 3" fill="none" pointerEvents="none" />
      )}
      {!compact && (
        <g fontSize="7" fill="#7d879f" fontWeight={600} letterSpacing="0.06em" pointerEvents="none">
          <text x="26" y="20">{view === 'front' ? 'R' : 'L'}</text>
          <text x="168" y="20">{view === 'front' ? 'L' : 'R'}</text>
        </g>
      )}
    </svg>
  )
}
