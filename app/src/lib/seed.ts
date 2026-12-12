// FICTIONAL demo data for "Alex Morgan", a 45-year-old office worker.
// Every record here is synthetic and must be labelled as such in the UI.
import { addDays, isoDate, startOfDay } from './dates.ts'
import type { AppState, FollowUp, FunctionalCheckin, HealthObservation } from './types.ts'

export function buildDemoState(today = new Date(), makeId?: (prefix: string) => string): AppState {
  let sequence = 0
  const id = makeId ?? ((prefix: string) => `${prefix}_demo_${++sequence}`)
  const base = startOfDay(today)
  const at = (days: number, hour = 9) => {
    const d = addDays(base, days)
    d.setHours(hour, 15, 0, 0)
    return d.toISOString()
  }
  const day = (days: number) => isoDate(addDays(base, days))

  const obs = (o: Partial<HealthObservation> & Pick<HealthObservation, 'regionId' | 'sensation' | 'intensity'>, createdDaysAgo: number): HealthObservation => ({
    id: id('obs'),
    side: 'center',
    description: '',
    onsetDate: day(-createdDaysAgo),
    frequency: 'occasional',
    previousEpisodes: 'no',
    routineChanges: [],
    functionalImpact: 'mild',
    trend: 'unchanged',
    discussedWithProfessional: false,
    status: 'active',
    createdAt: at(-createdDaysAgo, 19),
    updatedAt: at(-createdDaysAgo, 19),
    notes: [],
    ...o,
  })

  // Lower back — the recurring story used in the demo.
  const lb1 = obs({ regionId: 'lower-back', sensation: 'Ache', description: 'Dull ache after a long day at the desk.', intensity: 3, functionalImpact: 'none', routineChanges: ['More desk time'], status: 'resolved', trend: 'improving' }, 41)
  const lb2 = obs({ regionId: 'lower-back', sensation: 'Ache', description: 'Ache returned after a weekend of gardening.', intensity: 4, previousEpisodes: 'yes', functionalImpact: 'mild', status: 'resolved' }, 28)
  const lb3 = obs({ regionId: 'lower-back', sensation: 'Stiffness', description: 'Stiff in the morning, hard to tie shoes.', intensity: 5, previousEpisodes: 'yes', functionalImpact: 'moderate', status: 'resolved', trend: 'unchanged' }, 16)
  const lb4 = obs({ regionId: 'lower-back', sensation: 'Ache', description: 'Ache while sitting, had to stand during meetings.', intensity: 6, previousEpisodes: 'yes', functionalImpact: 'moderate', frequency: 'occasional', routineChanges: ['More desk time', 'Less exercise'], status: 'active', trend: 'unchanged' }, 4)

  const knee = obs({ regionId: 'knees', side: 'right', sensation: 'Pain', description: 'Front of the right knee after resuming running.', intensity: 4, functionalImpact: 'mild', routineChanges: ['New exercise'], status: 'improving', trend: 'improving' }, 21)
  const neck = obs({ regionId: 'neck', sensation: 'Stiffness', description: 'Stiff neck after a long flight.', intensity: 2, functionalImpact: 'none', status: 'resolved', trend: 'improving' }, 63)
  const wrist = obs({ regionId: 'wrists-hands', side: 'right', sensation: 'Tingling', description: 'Occasional tingling in the right fingers, mostly evenings.', intensity: 2, functionalImpact: 'mild', routineChanges: ['More desk time'], status: 'active', trend: 'unchanged' }, 9)
  const head = obs({ regionId: 'head', sensation: 'Headache', description: 'Tension-type feeling across the forehead, end of day.', intensity: 4, functionalImpact: 'mild', routineChanges: ['Less sleep', 'More stress'], status: 'resolved', trend: 'improving', discussedWithProfessional: true }, 35)
  head.notes.push({ id: id('note'), createdAt: at(-30, 12), text: 'Mentioned to my GP. Plan: keep tracking alongside sleep.' })

  const fu = (o: HealthObservation, scheduledDaysAgo: number, f: Partial<FollowUp>): FollowUp => ({
    id: id('fu'),
    observationId: o.id,
    scheduledAt: at(-scheduledDaysAgo, 9),
    status: 'completed',
    completedAt: at(-scheduledDaysAgo, 12),
    ...f,
  })

  const followUps: FollowUp[] = [
    fu(lb1, 38, { progression: 'resolved', intensity: 0, functionalImpact: 'none' }),
    fu(lb2, 25, { progression: 'improved', intensity: 2, functionalImpact: 'none' }),
    fu(lb2, 21, { progression: 'resolved', intensity: 0, functionalImpact: 'none' }),
    fu(lb3, 13, { progression: 'unchanged', intensity: 5, functionalImpact: 'moderate', notes: 'Still stiff on waking.' }),
    fu(lb3, 9, { progression: 'resolved', intensity: 1, functionalImpact: 'none' }),
    fu(knee, 18, { progression: 'unchanged', intensity: 4, functionalImpact: 'mild' }),
    fu(knee, 11, { progression: 'improved', intensity: 2, functionalImpact: 'mild', notes: 'Paused running, walking instead.' }),
    fu(neck, 60, { progression: 'resolved', intensity: 0, functionalImpact: 'none' }),
    fu(head, 32, { progression: 'improved', intensity: 2 }),
    fu(head, 27, { progression: 'resolved', intensity: 0 }),
    fu(wrist, 6, { progression: 'unchanged', intensity: 2, functionalImpact: 'mild' }),
    // Due today: lower-back follow-up, and an upcoming knee follow-up.
    { id: id('fu'), observationId: lb4.id, scheduledAt: at(-1, 9), status: 'scheduled' },
    { id: id('fu'), observationId: knee.id, scheduledAt: at(3, 9), status: 'scheduled' },
  ]

  // Weekly functional check-ins over ~10 weeks. Mobility dips recently.
  const series: Array<[number, number, number, number, number]> = [
    // mobility, energy, sleep, daily, activity
    [4, 4, 4, 4, 4], [4, 3, 3, 4, 4], [4, 4, 4, 4, 3], [4, 3, 3, 4, 4], [4, 4, 4, 4, 4],
    [3, 3, 3, 4, 3], [4, 4, 4, 4, 4], [3, 3, 4, 3, 3], [3, 3, 3, 3, 2], [3, 4, 4, 3, 3],
  ]
  const checkins: FunctionalCheckin[] = series.map(([m, e, s, d, a], i) => ({
    id: id('chk'),
    createdAt: at(-(series.length - 1 - i) * 7 - 1, 20),
    mobility: m,
    energy: e,
    sleepQuality: s,
    dailyFunctioning: d,
    activity: a,
  }))

  return {
    version: 1,
    profile: { displayName: 'Alex Morgan' },
    isDemo: true,
    clockOffsetDays: 0,
    observations: [neck, lb1, head, lb2, knee, lb3, wrist, lb4],
    followUps,
    checkins,
    preventive: [
      { id: id('prev'), title: 'Dental check-up', description: 'Routine dental visit.', source: 'Recorded by user', scheduledDate: day(-52), status: 'completed', completedAt: at(-52) },
      { id: id('prev'), title: 'Blood pressure check', description: 'Pharmacy blood pressure measurement.', source: 'Recorded by user', scheduledDate: day(-24), status: 'completed', completedAt: at(-24) },
      { id: id('prev'), title: 'Discuss recurring lower-back discomfort with GP', description: 'Bring the SIGNAL consultation report.', source: 'Reminder created from health history', scheduledDate: day(6), status: 'planned' },
      { id: id('prev'), title: 'Annual GP appointment', description: 'Yearly general check-up.', source: 'Recorded by user', scheduledDate: day(19), status: 'planned' },
      { id: id('prev'), title: 'Eye examination', description: 'Last exam was two years ago.', source: 'Recorded by user', scheduledDate: day(47), status: 'planned' },
    ],
    consultations: [
      { id: id('con'), date: day(-30), professional: 'General practitioner', observationIds: [head.id], notes: 'Discussed end-of-day headaches.' },
    ],
    reportQuestions: [
      'What could be contributing to my recurring lower-back discomfort?',
      'Are there movements or habits I should change at my desk?',
    ],
  }
}

export function buildEmptyState(): AppState {
  return {
    version: 1,
    profile: { displayName: '' },
    isDemo: false,
    clockOffsetDays: 0,
    observations: [],
    followUps: [],
    checkins: [],
    preventive: [],
    consultations: [],
    reportQuestions: [],
  }
}
