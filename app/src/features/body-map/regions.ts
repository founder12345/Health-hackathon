/**
 * The 17 mesh regions (BRIEF §5A): the contract between the 3D viewer and the rest of the app.
 * Keys are durable — never rename them. What people can describe inside each region
 * (sub-areas, qualities, signs…) lives in `catalog.ts`; urgent wording in `urgent.ts`.
 */
import { label } from './catalog';

/** Side reported by the mesh for a tap (person's sides). The person's own laterality choice is `Laterality` in catalog.ts. */
export type Side = 'left' | 'right' | 'center';

export interface RegionInfo {
  key: string;
  label: string;
  /** Which camera view shows the region best (used by the list to turn the body). */
  view: 'front' | 'back' | 'both';
}

const KEYS = [
  'head', 'neck', 'shoulder', 'upperArm', 'elbow', 'forearm', 'hand', 'chest', 'abdomen',
  'upperBack', 'lowerBack', 'hip', 'thigh', 'knee', 'calf', 'ankle', 'foot',
] as const;
export type RegionKey = (typeof KEYS)[number];

const VIEW: Partial<Record<RegionKey, RegionInfo['view']>> = { chest: 'front', abdomen: 'front', upperBack: 'back', lowerBack: 'back' };

export const REGIONS: Record<string, RegionInfo> = Object.fromEntries(
  KEYS.map((key) => [key, { key, label: label(key), view: VIEW[key] ?? 'both' }]),
);

/** Region keys in display order, for the accessible list. */
export const REGION_ORDER: readonly string[] = KEYS;

export const PAIRED = new Set(['shoulder', 'upperArm', 'elbow', 'forearm', 'hand', 'hip', 'thigh', 'knee', 'calf', 'ankle', 'foot']);

export interface Selection {
  key: string;
  side: Side;
}

export function selectionLabel(sel: Selection) {
  const r = REGIONS[sel.key];
  if (!r) return '';
  if (sel.side === 'center') return r.label;
  return `${sel.side === 'left' ? 'Left' : 'Right'} ${r.label.toLowerCase()}`;
}
