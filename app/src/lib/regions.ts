import type { BodyView } from './types.ts'

export interface BodyRegion {
  id: string
  name: string
  /** Regions that exist on both sides of the body. */
  bilateral: boolean
  /** Name for one side, e.g. "knee" in "Right knee". */
  single?: string
  views: BodyView[]
  category: 'head-neck' | 'upper-limb' | 'torso' | 'lower-limb'
}

export const REGIONS: BodyRegion[] = [
  { id: 'head', name: 'Head', bilateral: false, views: ['front', 'back'], category: 'head-neck' },
  { id: 'neck', name: 'Neck', bilateral: false, views: ['front', 'back'], category: 'head-neck' },
  { id: 'shoulders', single: 'shoulder', name: 'Shoulders', bilateral: true, views: ['front', 'back'], category: 'upper-limb' },
  { id: 'arms', single: 'arm', name: 'Arms', bilateral: true, views: ['front', 'back'], category: 'upper-limb' },
  { id: 'elbows', single: 'elbow', name: 'Elbows', bilateral: true, views: ['front', 'back'], category: 'upper-limb' },
  { id: 'wrists-hands', single: 'wrist & hand', name: 'Wrists & hands', bilateral: true, views: ['front', 'back'], category: 'upper-limb' },
  { id: 'chest', name: 'Chest', bilateral: false, views: ['front'], category: 'torso' },
  { id: 'abdomen', name: 'Abdomen', bilateral: false, views: ['front'], category: 'torso' },
  { id: 'upper-back', name: 'Upper back', bilateral: false, views: ['back'], category: 'torso' },
  { id: 'lower-back', name: 'Lower back', bilateral: false, views: ['back'], category: 'torso' },
  { id: 'hips', single: 'hip', name: 'Hips', bilateral: true, views: ['front', 'back'], category: 'lower-limb' },
  { id: 'thighs', single: 'thigh', name: 'Thighs', bilateral: true, views: ['front', 'back'], category: 'lower-limb' },
  { id: 'knees', single: 'knee', name: 'Knees', bilateral: true, views: ['front', 'back'], category: 'lower-limb' },
  { id: 'calves', single: 'calf & shin', name: 'Calves & shins', bilateral: true, views: ['front', 'back'], category: 'lower-limb' },
  { id: 'ankles', single: 'ankle', name: 'Ankles', bilateral: true, views: ['front', 'back'], category: 'lower-limb' },
  { id: 'feet', single: 'foot', name: 'Feet', bilateral: true, views: ['front', 'back'], category: 'lower-limb' },
]

export const regionById = (id: string): BodyRegion =>
  REGIONS.find((r) => r.id === id) ?? { id, name: id, bilateral: false, views: ['front'], category: 'torso' }

/** Singular, lower-case label used in sentences: "lower-back discomfort". */
export const regionPhrase = (id: string): string => {
  const map: Record<string, string> = {
    head: 'head',
    neck: 'neck',
    shoulders: 'shoulder',
    arms: 'arm',
    elbows: 'elbow',
    'wrists-hands': 'wrist/hand',
    chest: 'chest',
    abdomen: 'abdominal',
    'upper-back': 'upper-back',
    'lower-back': 'lower-back',
    hips: 'hip',
    thighs: 'thigh',
    knees: 'knee',
    calves: 'lower-leg',
    ankles: 'ankle',
    feet: 'foot',
  }
  return map[id] ?? id
}

export const sideLabel = (side: string): string =>
  side === 'left' ? 'Left' : side === 'right' ? 'Right' : side === 'both' ? 'Both sides' : ''
