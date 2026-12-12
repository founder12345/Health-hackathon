/**
 * Draft of what the person describes on the body map (catalogue schema 1.0, `observation`).
 *
 * - Several locations per draft; adding one never removes another.
 * - A location stores catalogue ids only: region, optional sub-area, laterality… never a
 *   mesh triangle / face index, never a supposed organ.
 * - Storage limit (BRIEF data model): `health_observations` has ONE `body_region_id`.
 *   Multi-location drafts can only be saved once a relational table exists
 *   (proposed `observation_locations`, see docs/decisions/003-body-map-catalogue.md).
 */
import {
  ATLAS_VERSION, CATALOG_VERSION, label,
  type Depth, type Extent, type Frequency, type IntensityFrame, type Laterality, type Progression,
} from './catalog';

export interface LocationDraft {
  locationId: string;
  regionId: string;
  subregionId?: string;
  laterality: Laterality;
  extent?: Extent;
  depth?: Depth;
  qualities: string[];
  /** Free words, used with the `other_or_own_words` quality or on their own. */
  ownWords?: string;
  reportedIntensity?: number;
  intensityFrame?: IntensityFrame;
  associatedSymptoms: string[];
  radiation?: boolean;
  radiationTo?: string;
  notes?: string;
  /** UI only: which side of the model to highlight. Not part of the stored record. */
  meshSide?: 'left' | 'right' | 'center';
}

export interface EpisodeDraft {
  frequency?: Frequency;
  progression?: Progression;
  triggers: string[];
}

export interface ObservationDraft {
  schemaVersion: string;
  atlasVersion: string;
  bodyModelVersion: string;
  episode: EpisodeDraft;
  locations: Omit<LocationDraft, 'meshSide'>[];
}

let seq = 0;
export const newLocation = (regionId: string, laterality: Laterality, meshSide?: LocationDraft['meshSide']): LocationDraft => ({
  locationId: `loc-${Date.now().toString(36)}-${(seq++).toString(36)}`,
  regionId, laterality, meshSide, qualities: [], associatedSymptoms: [],
});

export function toObservation(locations: LocationDraft[], episode: EpisodeDraft, bodyModelVersion: string): ObservationDraft {
  return {
    schemaVersion: CATALOG_VERSION,
    atlasVersion: ATLAS_VERSION,
    bodyModelVersion,
    episode,
    locations: locations.map(({ meshSide: _ui, ...rest }) => rest),
  };
}

const SIDE_WORD: Partial<Record<Laterality, string>> = { left: 'left', right: 'right', bilateral: 'both sides', midline: 'middle' };

export function locationLabel(l: LocationDraft) {
  const region = label(l.regionId);
  const side = SIDE_WORD[l.laterality];
  const sub = l.subregionId ? label(l.subregionId).toLowerCase() : '';
  const head = side ? `${region} · ${side}` : region;
  return sub ? `${head} · ${sub}` : head;
}

/** Plain sentence for Élias: what the person said, nothing inferred. */
export function describeForAssistant(locations: LocationDraft[], episode: EpisodeDraft) {
  const parts = locations.map((l) => {
    const words = [
      ...l.qualities.filter((q) => q !== 'other_or_own_words').map((q) => label(q).toLowerCase()),
      ...(l.ownWords ? [`“${l.ownWords}”`] : []),
    ];
    const signs = l.associatedSymptoms.map((s) => label(s).toLowerCase());
    let s = locationLabel(l).toLowerCase().replace(/ · /g, ", ");
    if (words.length) s += `: ${words.join(', ')}`;
    if (signs.length) s += ` (also ${signs.join(', ')})`;
    if (l.radiation) s += l.radiationTo ? `, spreading to ${l.radiationTo}` : ', spreading';
    return s;
  });
  const extra = [
    episode.frequency && label(episode.frequency).toLowerCase(),
    episode.progression && label(episode.progression).toLowerCase(),
    episode.triggers.length ? `worse ${episode.triggers.map((t) => label(t).toLowerCase()).join(', ')}` : '',
  ].filter(Boolean);
  const where = parts.length > 1 ? `in several places — ${parts.join('; ')}` : `in my ${parts[0]}`;
  return `I noted discomfort ${where}${extra.length ? ` (${extra.join(', ')})` : ''}. What should I note?`;
}
