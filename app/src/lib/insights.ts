// Descriptive health intelligence.
//
// The MVP uses deterministic, rule-based summarisation so every sentence can
// be traced back to records the user created. An LLM can be plugged in behind
// the same `HealthSummary` shape (see supabase/functions/summarize), but its
// output must obey the same rules: describe, never diagnose.
import { daysBetween } from './dates'
import { regionById, regionPhrase } from './regions'
import type { AppState, FollowUp, FunctionalImpact, HealthObservation } from './types'

const IMPACT_RANK: Record<FunctionalImpact, number> = { none: 0, mild: 1, moderate: 2, severe: 3 }

export interface DataPoint {
  date: string
  intensity: number
  impact: FunctionalImpact
  kind: 'observation' | 'follow-up'
  observationId: string
}

export interface RegionPattern {
  regionId: string
  occurrences: number // observations within the window
  windowDays: number
  firstIntensity: number
  lastIntensity: number
  impactIncreasing: boolean
  recurring: boolean
  hasActive: boolean
  discussed: boolean
  sentence: string
  suggestDiscuss: boolean
}

export interface HealthSummary {
  generatedAt: string
  overview: string
  patterns: RegionPattern[]
  functional: string[]
  missing: string[]
  questions: string[]
  sourceCount: number
}

export const followUpsFor = (state: AppState, observationId: string) =>
  state.followUps.filter((f) => f.observationId === observationId).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))

export const latestIntensity = (o: HealthObservation, followUps: FollowUp[]) => {
  const done = followUps.filter((f) => f.observationId === o.id && f.status === 'completed' && f.intensity !== undefined)
  done.sort((a, b) => (a.completedAt ?? '').localeCompare(b.completedAt ?? ''))
  return done.length ? done[done.length - 1].intensity! : o.intensity
}

export const dataPointsForRegion = (state: AppState, regionId: string): DataPoint[] => {
  const pts: DataPoint[] = []
  for (const o of state.observations.filter((x) => x.regionId === regionId)) {
    pts.push({ date: o.createdAt, intensity: o.intensity, impact: o.functionalImpact, kind: 'observation', observationId: o.id })
    for (const f of state.followUps) {
      if (f.observationId === o.id && f.status === 'completed' && f.intensity !== undefined) {
        pts.push({ date: f.completedAt ?? f.scheduledAt, intensity: f.intensity, impact: f.functionalImpact ?? o.functionalImpact, kind: 'follow-up', observationId: o.id })
      }
    }
  }
  return pts.sort((a, b) => a.date.localeCompare(b.date))
}

const hasActiveIn = (xs: HealthObservation[]) => xs.some((o) => o.status !== 'resolved')

const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const num = (n: number) => (n <= 10 ? words[n] : String(n))
const occasions = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `on ${num(n)} occasions`)
const windowLabel = (d: number) => (d % 7 === 0 ? `${num(d / 7)} weeks` : `${d} days`)

export function regionPattern(state: AppState, regionId: string, now: Date, windowDays = 42): RegionPattern | null {
  const all = state.observations.filter((o) => o.regionId === regionId)
  if (!all.length) return null
  const inWindow = all.filter((o) => daysBetween(o.createdAt, now) <= windowDays)
  const sorted = [...(inWindow.length ? inWindow : all)].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const first = sorted[0]
  const last = sorted[sorted.length - 1]
  const lastIntensity = latestIntensity(last, state.followUps)
  // Compare the first entry's daily impact with the most recent two entries.
  const earlyImpact = IMPACT_RANK[first.functionalImpact]
  const lateImpact = Math.max(...sorted.slice(-2).map((o) => IMPACT_RANK[o.functionalImpact]))
  const impactIncreasing = sorted.length >= 2 && lateImpact > earlyImpact
  const hasActive = all.some((o) => o.status !== 'resolved')
  const recurring = inWindow.length >= 2
  const discussed = all.some((o) => o.discussedWithProfessional)
  const phrase = regionPhrase(regionId)

  const parts: string[] = []
  if (inWindow.length >= 2) {
    parts.push(`You have recorded ${phrase} discomfort ${occasions(inWindow.length)} over the past ${windowLabel(windowDays)}.`)
  } else if (inWindow.length === 1) {
    parts.push(`You recorded ${phrase} discomfort ${daysBetween(first.createdAt, now) === 0 ? 'today' : `${daysBetween(first.createdAt, now)} days ago`}.`)
  } else {
    parts.push(`Your last ${phrase} entry was ${daysBetween(last.createdAt, now)} days ago.`)
  }
  const lastFu = state.followUps
    .filter((f) => sorted.some((o) => o.id === f.observationId) && f.status === 'completed' && f.progression)
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))[0]
  if (first.intensity !== lastIntensity) {
    parts.push(`Reported intensity moved from ${first.intensity}/10 to ${lastIntensity}/10.`)
  }
  if (lastFu && sorted.length === 1 && hasActiveIn(sorted)) {
    parts.push(`Your latest follow-up described it as ${lastFu.progression}.`)
  }
  if (impactIncreasing) parts.push('Your most recent entries indicate it has increasingly affected your daily activities.')
  if (!hasActive) parts.push('All of these entries are currently marked as resolved.')

  const suggestDiscuss = hasActive && !discussed && (inWindow.length >= 3 || impactIncreasing || lastIntensity >= 7)
  if (suggestDiscuss) parts.push('This history may be useful to discuss with a healthcare professional.')

  return {
    regionId,
    occurrences: inWindow.length,
    windowDays,
    firstIntensity: first.intensity,
    lastIntensity,
    impactIncreasing,
    recurring,
    hasActive,
    discussed,
    sentence: parts.join(' '),
    suggestDiscuss,
  }
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN)

export function functionalTrend(state: AppState) {
  const c = [...state.checkins].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const recent = c.slice(-3)
  const prior = c.slice(-6, -3)
  const keys = [
    ['mobility', 'mobility'],
    ['energy', 'energy'],
    ['sleepQuality', 'sleep quality'],
    ['dailyFunctioning', 'ability to do everyday tasks'],
    ['activity', 'daily activity'],
  ] as const
  return keys.map(([k, label]) => {
    const r = avg(recent.map((x) => x[k]))
    const p = avg(prior.map((x) => x[k]))
    const delta = r - p
    const direction: 'up' | 'down' | 'stable' | 'unknown' = Number.isNaN(delta) ? 'unknown' : delta >= 0.5 ? 'up' : delta <= -0.5 ? 'down' : 'stable'
    return { key: k, label, recent: r, prior: p, direction }
  })
}

export function generateSummary(state: AppState, now: Date): HealthSummary {
  const regionIds = [...new Set(state.observations.map((o) => o.regionId))]
  const patterns = regionIds
    .map((r) => regionPattern(state, r, now))
    .filter((p): p is RegionPattern => !!p && (p.hasActive || p.occurrences > 0))
    .sort((a, b) => Number(b.suggestDiscuss) - Number(a.suggestDiscuss) || Number(b.hasActive) - Number(a.hasActive) || b.occurrences - a.occurrences)

  const active = state.observations.filter((o) => o.status !== 'resolved')
  const recurringRegions = patterns.filter((p) => p.recurring)
  const overview =
    state.observations.length === 0
      ? 'No observations recorded yet. Select a region on the body map to create your first entry.'
      : `You have ${num(active.length)} open observation${active.length === 1 ? '' : 's'}${
          recurringRegions.length
            ? `, and ${recurringRegions.map((p) => regionPhrase(p.regionId)).join(' and ')} discomfort has recurred in recent weeks`
            : ''
        }.`

  const functional: string[] = []
  for (const t of functionalTrend(state)) {
    if (t.direction === 'down') functional.push(`Your self-reported ${t.label} has been lower in your last three check-ins (${t.recent.toFixed(1)} vs ${t.prior.toFixed(1)} out of 5).`)
    if (t.direction === 'up') functional.push(`Your self-reported ${t.label} has been higher in your last three check-ins (${t.recent.toFixed(1)} vs ${t.prior.toFixed(1)} out of 5).`)
  }

  const missing: string[] = []
  for (const o of active) {
    const fus = state.followUps.filter((f) => f.observationId === o.id)
    if (!fus.some((f) => f.status === 'scheduled')) missing.push(`No follow-up is scheduled for your ${regionPhrase(o.regionId)} observation.`)
    if (!o.description) missing.push(`Your ${regionPhrase(o.regionId)} entry has no description yet.`)
  }
  const lastCheckin = [...state.checkins].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  if (!lastCheckin || daysBetween(lastCheckin.createdAt, now) > 10) missing.push('No functional check-in in the last 10 days.')

  const questions: string[] = []
  for (const p of patterns.filter((x) => x.suggestDiscuss)) {
    const name = regionPhrase(p.regionId)
    questions.push(`My ${name} discomfort has come back ${occasions(p.occurrences)} in ${windowLabel(p.windowDays)}. What could be contributing to it?`)
    if (p.impactIncreasing) questions.push(`It is starting to affect my daily activities. What should I watch for, and when should I seek care?`)
  }

  return {
    generatedAt: now.toISOString(),
    overview,
    patterns,
    functional,
    missing: [...new Set(missing)].slice(0, 5),
    questions,
    sourceCount: state.observations.length + state.followUps.filter((f) => f.status === 'completed').length + state.checkins.length,
  }
}

export const regionDisplayName = (id: string) => regionById(id).name
