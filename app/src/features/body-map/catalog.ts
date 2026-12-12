/**
 * Body-map description catalogue (schema 1.0) — the descriptive data shown after a tap.
 *
 * - Ids are durable: store them, never the label and never a mesh triangle.
 * - Sub-areas are **choices offered to the person** after they pick a large region;
 *   the 3D mesh does not detect them and must never be presented as if it did.
 * - Left / right always mean the represented person's sides, whatever the camera view.
 * - Nothing here diagnoses, ranks risk or proves safety. Urgent wording lives apart, in `urgent.ts`.
 */

export const CATALOG_VERSION = '1.0';
/** Version of the region atlas the locations refer to (17 mesh regions + 3 text-only). Bump if regions change. */
export const ATLAS_VERSION = 'signal-body-atlas-1';

/* ------------------------------------------------------------------ option lists */

export const QUALITY_OPTIONS = [
  'ache', 'sharp_or_stabbing', 'burning', 'shooting_or_electric', 'throbbing',
  'cramp_or_spasm', 'pressure_or_tightness', 'pulling', 'tender_to_touch', 'other_or_own_words',
] as const;
export const ASSOCIATED_SYMPTOMS = [
  'tingling', 'numbness', 'weakness', 'stiffness', 'swelling',
  'warmth_or_redness', 'bruising', 'rash_or_blisters', 'itching', 'other',
] as const;
export const LATERALITY = ['left', 'right', 'bilateral', 'midline', 'not_applicable', 'unknown'] as const;
export const EXTENT = ['point', 'small_area', 'large_area', 'diffuse', 'moving', 'multiple_sites', 'unknown'] as const;
export const DEPTH = ['surface', 'deep_or_internal', 'both', 'unsure'] as const;
export const PROGRESSION = ['new', 'unchanged', 'improving', 'worsening', 'resolved', 'unsure'] as const;
export const FREQUENCY = ['constant', 'comes_and_goes', 'episodes', 'unsure'] as const;
export const INTENSITY_FRAME = ['current', 'average', 'worst'] as const;
export const CONTEXT = [
  'rest', 'movement', 'activity', 'breathing_or_cough', 'touch_or_pressure', 'meals',
  'urination', 'bowel_movement', 'night_or_morning', 'other', 'unknown',
] as const;

export type Quality = (typeof QUALITY_OPTIONS)[number];
export type Symptom = (typeof ASSOCIATED_SYMPTOMS)[number];
export type Laterality = (typeof LATERALITY)[number];
export type Extent = (typeof EXTENT)[number];
export type Depth = (typeof DEPTH)[number];
export type Progression = (typeof PROGRESSION)[number];
export type Frequency = (typeof FREQUENCY)[number];
export type IntensityFrame = (typeof INTENSITY_FRAME)[number];
export type Context = (typeof CONTEXT)[number];

/* ------------------------------------------------------------------ regions */

export interface CatalogRegion {
  id: string;
  /** false = text-only choice, never drawn or highlighted on the model */
  meshRegion: boolean;
  subregions: readonly string[];
  descriptors: readonly string[];
  rule?: string;
}

const R = (id: string, subregions: string[], descriptors: string[]): CatalogRegion => ({ id, meshRegion: true, subregions, descriptors });

export const CATALOG_REGIONS: readonly CatalogRegion[] = [
  R('head', ['scalp', 'forehead', 'temple_left_right', 'crown', 'back_of_head', 'eye_or_around_eye', 'behind_eye', 'ear', 'cheek', 'jaw', 'teeth_or_mouth', 'nose_or_sinus_area', 'diffuse_face'],
    ['pressure', 'throbbing', 'ache', 'sharp', 'burning', 'shooting', 'eye_area', 'face_or_jaw']),
  R('neck', ['front', 'left_side', 'right_side', 'back_or_nape', 'base_of_skull', 'throat'],
    ['stiff', 'ache', 'sharp', 'burning', 'shooting', 'tender', 'spreads_to_shoulder_or_arm']),
  R('shoulder', ['front', 'top', 'outer', 'back', 'left_right'],
    ['ache', 'sharp', 'stiff', 'with_reaching_or_lifting', 'tender', 'clicking', 'weakness_reported']),
  R('upperArm', ['front', 'back', 'inner', 'outer', 'left_right'],
    ['ache', 'cramp', 'tender', 'burning', 'tingling_or_numbness', 'weakness', 'spreading']),
  R('elbow', ['front', 'back', 'inner', 'outer', 'left_right'],
    ['inner_or_outer', 'ache', 'sharp', 'stiff', 'swelling_reported', 'tingling', 'with_bending_or_gripping']),
  R('forearm', ['front', 'back', 'inner', 'outer', 'left_right'],
    ['ache', 'burning', 'cramp', 'tender', 'tingling_or_numbness', 'weakness', 'spreading']),
  R('hand', ['wrist', 'palm', 'back_of_hand', 'thumb', 'fingers', 'left_right'],
    ['tingling_or_numbness', 'stiff', 'swelling_reported', 'with_gripping_or_twisting', 'sharp', 'burning', 'weakness']),
  R('chest', ['sternum_or_center', 'left_right_front_chest', 'front_ribs', 'side_ribs', 'breast_or_under_breast_optional', 'diffuse'],
    ['pressure_or_tightness', 'sharp', 'burning', 'worse_with_breath_or_cough', 'tender', 'ache', 'spreading']),
  R('abdomen', ['upper_center_epigastric', 'upper_right', 'upper_left', 'around_navel', 'lower_right', 'lower_left', 'lower_center_suprapubic', 'left_flank', 'right_flank', 'diffuse', 'deep_or_unsure'],
    ['cramp', 'burning', 'pressure_or_fullness', 'sharp', 'ache', 'diffuse', 'around_meals', 'spreads_to_back_or_groin']),
  R('upperBack', ['between_shoulder_blades', 'shoulder_blade_left_right', 'upper_midline', 'upper_left_right', 'middle_midline', 'middle_left_right'],
    ['ache', 'stiff', 'sharp', 'cramp', 'burning', 'tender', 'spreads_to_chest_or_arm']),
  R('lowerBack', ['lumbar_midline', 'lumbar_left_right', 'back_flank_left_right', 'sacrum', 'coccyx'],
    ['ache', 'stiff', 'sharp_with_movement', 'cramp', 'burning', 'spreads_to_buttock_or_leg', 'tingling_reported']),
  R('hip', ['front_or_groin', 'outer_hip', 'back_or_buttock', 'left_right', 'deep_or_unsure'],
    ['ache', 'stiff', 'groin_area', 'outer_hip', 'buttock', 'sharp', 'with_walking_or_weight_bearing', 'clicking']),
  R('thigh', ['front', 'back', 'inner', 'outer', 'left_right'],
    ['ache', 'cramp', 'tender', 'burning', 'tingling_or_numbness', 'weakness', 'spreads_from_hip_or_back']),
  R('knee', ['front_or_kneecap', 'back', 'inner', 'outer', 'left_right'],
    ['with_stairs_or_squatting', 'swelling_reported', 'stiff', 'clicking', 'unstable_feeling', 'sharp', 'ache']),
  R('calf', ['front_shin', 'back_calf', 'inner', 'outer', 'left_right', 'whole_lower_leg'],
    ['cramp', 'ache', 'tender', 'with_activity', 'swelling_reported', 'tingling_or_numbness']),
  R('ankle', ['inner', 'outer', 'front', 'back', 'around_ankle', 'left_right'],
    ['swelling_reported', 'sharp', 'stiff', 'unstable_feeling', 'ache', 'tender']),
  R('foot', ['heel', 'arch', 'sole', 'top_of_foot', 'toes', 'left_right', 'whole_foot'],
    ['heel_area', 'arch_or_sole', 'top', 'burning', 'tingling_or_numbness', 'swelling_reported', 'sharp', 'first_steps_or_walking']),
  { id: 'pelvis_text_only', meshRegion: false, descriptors: [],
    subregions: ['pelvis', 'left_groin', 'right_groin', 'perineum', 'genital_area', 'private_or_unsure'],
    rule: 'Optional discrete text choice; no explicit model rendering.' },
  { id: 'multiple_or_diffuse', meshRegion: false, descriptors: [],
    subregions: ['multiple_sites', 'whole_body', 'moves_or_migrates', 'unsure'],
    rule: 'Do not require one coordinate.' },
  { id: 'other_unknown', meshRegion: false, descriptors: [],
    subregions: ['other_area', 'cannot_localize', 'prefer_not_to_say'],
    rule: 'Optional free text; never block completion.' },
];

export const CATALOG_BY_ID: Record<string, CatalogRegion> = Object.fromEntries(CATALOG_REGIONS.map((r) => [r.id, r]));
export const TEXT_ONLY_REGIONS = CATALOG_REGIONS.filter((r) => !r.meshRegion).map((r) => r.id);

/** `left_right` only says "this sub-area has a side": the side picker covers it, so it is not offered as a sub-area. */
export const offeredSubregions = (regionId: string) =>
  (CATALOG_BY_ID[regionId]?.subregions ?? []).filter((s) => s !== 'left_right');

/* ------------------------------------------------------------------ region descriptors
 * Each region descriptor is sorted into what it actually describes, so pain qualities
 * stay apart from associated signs. Descriptors that only name a place are already
 * offered as sub-areas and are not repeated.
 */
type DescriptorUse =
  | { kind: 'quality'; id: Quality | 'pressure_or_fullness' }
  | { kind: 'symptom'; id: Symptom | 'clicking' | 'unstable_feeling' }
  | { kind: 'symptoms'; ids: Symptom[] }
  | { kind: 'context'; id: Context | 'reaching_or_lifting' | 'bending_or_gripping' | 'gripping_or_twisting' | 'walking_or_weight_bearing' | 'stairs_or_squatting' | 'first_steps' }
  | { kind: 'quality+context'; id: Quality; context: Context }
  | { kind: 'radiation' }
  | { kind: 'extent'; id: Extent }
  | { kind: 'place' };

export const DESCRIPTOR_USE: Record<string, DescriptorUse> = {
  ache: { kind: 'quality', id: 'ache' },
  sharp: { kind: 'quality', id: 'sharp_or_stabbing' },
  burning: { kind: 'quality', id: 'burning' },
  shooting: { kind: 'quality', id: 'shooting_or_electric' },
  throbbing: { kind: 'quality', id: 'throbbing' },
  cramp: { kind: 'quality', id: 'cramp_or_spasm' },
  pressure: { kind: 'quality', id: 'pressure_or_tightness' },
  pressure_or_tightness: { kind: 'quality', id: 'pressure_or_tightness' },
  pressure_or_fullness: { kind: 'quality', id: 'pressure_or_fullness' },
  tender: { kind: 'quality', id: 'tender_to_touch' },
  sharp_with_movement: { kind: 'quality+context', id: 'sharp_or_stabbing', context: 'movement' },
  stiff: { kind: 'symptom', id: 'stiffness' },
  weakness: { kind: 'symptom', id: 'weakness' },
  weakness_reported: { kind: 'symptom', id: 'weakness' },
  swelling_reported: { kind: 'symptom', id: 'swelling' },
  tingling: { kind: 'symptom', id: 'tingling' },
  tingling_reported: { kind: 'symptom', id: 'tingling' },
  tingling_or_numbness: { kind: 'symptoms', ids: ['tingling', 'numbness'] },
  clicking: { kind: 'symptom', id: 'clicking' },
  unstable_feeling: { kind: 'symptom', id: 'unstable_feeling' },
  with_reaching_or_lifting: { kind: 'context', id: 'reaching_or_lifting' },
  with_bending_or_gripping: { kind: 'context', id: 'bending_or_gripping' },
  with_gripping_or_twisting: { kind: 'context', id: 'gripping_or_twisting' },
  with_walking_or_weight_bearing: { kind: 'context', id: 'walking_or_weight_bearing' },
  with_stairs_or_squatting: { kind: 'context', id: 'stairs_or_squatting' },
  first_steps_or_walking: { kind: 'context', id: 'first_steps' },
  with_activity: { kind: 'context', id: 'activity' },
  around_meals: { kind: 'context', id: 'meals' },
  worse_with_breath_or_cough: { kind: 'context', id: 'breathing_or_cough' },
  spreading: { kind: 'radiation' },
  spreads_to_shoulder_or_arm: { kind: 'radiation' },
  spreads_to_back_or_groin: { kind: 'radiation' },
  spreads_to_chest_or_arm: { kind: 'radiation' },
  spreads_to_buttock_or_leg: { kind: 'radiation' },
  spreads_from_hip_or_back: { kind: 'radiation' },
  diffuse: { kind: 'extent', id: 'diffuse' },
  eye_area: { kind: 'place' }, face_or_jaw: { kind: 'place' }, inner_or_outer: { kind: 'place' },
  groin_area: { kind: 'place' }, outer_hip: { kind: 'place' }, buttock: { kind: 'place' },
  heel_area: { kind: 'place' }, arch_or_sole: { kind: 'place' }, top: { kind: 'place' },
};

/** Qualities, signs and moments relevant to a region first, then the rest of each list. */
export function regionOptions(regionId: string) {
  const r = CATALOG_BY_ID[regionId];
  const qualities: string[] = [];
  const symptoms: string[] = [];
  const contexts: string[] = [];
  let radiation = false;
  for (const d of r?.descriptors ?? []) {
    const u = DESCRIPTOR_USE[d];
    if (!u) continue;
    if (u.kind === 'quality') qualities.push(u.id);
    else if (u.kind === 'quality+context') { qualities.push(u.id); contexts.push(u.context); }
    else if (u.kind === 'symptom') symptoms.push(u.id);
    else if (u.kind === 'symptoms') symptoms.push(...u.ids);
    else if (u.kind === 'context') contexts.push(u.id);
    else if (u.kind === 'radiation') radiation = true;
  }
  const uniq = (a: string[]) => [...new Set(a)];
  const rest = <T extends string>(first: string[], all: readonly T[]) => all.filter((x) => !first.includes(x));
  const q = uniq(qualities);
  const s = uniq(symptoms);
  const c = uniq(contexts);
  return {
    qualities: q, moreQualities: rest(q, QUALITY_OPTIONS),
    symptoms: s, moreSymptoms: rest(s, ASSOCIATED_SYMPTOMS),
    contexts: c, moreContexts: rest(c, CONTEXT),
    radiation,
  };
}

/* ------------------------------------------------------------------ labels (UI copy) */

export const LABELS: Record<string, string> = {
  // regions
  head: 'Head', neck: 'Neck', shoulder: 'Shoulder', upperArm: 'Upper arm', elbow: 'Elbow', forearm: 'Forearm',
  hand: 'Wrist & hand', chest: 'Chest', abdomen: 'Abdomen', upperBack: 'Upper back', lowerBack: 'Lower back',
  hip: 'Hip', thigh: 'Thigh', knee: 'Knee', calf: 'Calf & shin', ankle: 'Ankle', foot: 'Foot',
  pelvis_text_only: 'Pelvis or groin', multiple_or_diffuse: 'Several places or all over', other_unknown: 'Somewhere else / I don’t know',
  // sub-areas
  scalp: 'Scalp', forehead: 'Forehead', temple_left_right: 'Temple', crown: 'Top of the head', back_of_head: 'Back of the head',
  eye_or_around_eye: 'Eye or around it', behind_eye: 'Behind the eye', ear: 'Ear', cheek: 'Cheek', jaw: 'Jaw',
  teeth_or_mouth: 'Teeth or mouth', nose_or_sinus_area: 'Nose or sinus area', diffuse_face: 'All over the face',
  front: 'Front', back: 'Back', inner: 'Inner side', outer: 'Outer side', top: 'Top',
  left_side: 'Left side', right_side: 'Right side', back_or_nape: 'Back of the neck', base_of_skull: 'Base of the skull', throat: 'Throat',
  wrist: 'Wrist', palm: 'Palm', back_of_hand: 'Back of the hand', thumb: 'Thumb', fingers: 'Fingers',
  sternum_or_center: 'Centre of the chest', left_right_front_chest: 'Front, one side', front_ribs: 'Front ribs', side_ribs: 'Side ribs',
  breast_or_under_breast_optional: 'Breast or under the breast', diffuse: 'All over the area',
  upper_center_epigastric: 'Upper middle', upper_right: 'Upper right', upper_left: 'Upper left', around_navel: 'Around the navel',
  lower_right: 'Lower right', lower_left: 'Lower left', lower_center_suprapubic: 'Lower middle', left_flank: 'Left flank', right_flank: 'Right flank',
  deep_or_unsure: 'Deep inside / not sure',
  between_shoulder_blades: 'Between the shoulder blades', shoulder_blade_left_right: 'Shoulder blade', upper_midline: 'Upper, along the spine',
  upper_left_right: 'Upper, one side', middle_midline: 'Middle, along the spine', middle_left_right: 'Middle, one side',
  lumbar_midline: 'Low, along the spine', lumbar_left_right: 'Low, one side', back_flank_left_right: 'Flank, from the back', sacrum: 'Sacrum', coccyx: 'Tailbone',
  front_or_groin: 'Front or groin', outer_hip: 'Outer hip', back_or_buttock: 'Back or buttock',
  front_or_kneecap: 'Front or kneecap', front_shin: 'Shin', back_calf: 'Calf', whole_lower_leg: 'Whole lower leg',
  around_ankle: 'All around the ankle', heel: 'Heel', arch: 'Arch', sole: 'Sole', top_of_foot: 'Top of the foot', toes: 'Toes', whole_foot: 'Whole foot',
  pelvis: 'Pelvis', left_groin: 'Left groin', right_groin: 'Right groin', perineum: 'Perineum', genital_area: 'Genital area', private_or_unsure: 'Private / not sure',
  multiple_sites: 'Several places', whole_body: 'Whole body', moves_or_migrates: 'It moves around', unsure: 'Not sure',
  other_area: 'Another area', cannot_localize: 'I can’t say where', prefer_not_to_say: 'I’d rather not say',
  // qualities
  ache: 'Ache', sharp_or_stabbing: 'Sharp or stabbing', shooting_or_electric: 'Shooting or electric', throbbing: 'Throbbing',
  cramp_or_spasm: 'Cramp or spasm', pressure_or_tightness: 'Pressure or tightness', pressure_or_fullness: 'Pressure or fullness',
  pulling: 'Pulling', tender_to_touch: 'Tender to touch', other_or_own_words: 'Other, in my own words', burning: 'Burning',
  // associated signs
  tingling: 'Tingling', numbness: 'Numbness', weakness: 'Weakness', stiffness: 'Stiffness', swelling: 'Swelling',
  warmth_or_redness: 'Warmth or redness', bruising: 'Bruising', rash_or_blisters: 'Rash or blisters', itching: 'Itching', other: 'Other',
  clicking: 'Clicking or catching', unstable_feeling: 'Feels unstable',
  // laterality
  left: 'Left', right: 'Right', bilateral: 'Both sides', midline: 'Middle', not_applicable: 'Doesn’t apply', unknown: 'Not sure',
  // extent
  point: 'One precise point', small_area: 'A small area', large_area: 'A large area', moving: 'It moves', // diffuse / multiple_sites / unknown above
  // depth
  surface: 'On the surface', deep_or_internal: 'Deep inside', both: 'Both',
  // progression
  new: 'New', unchanged: 'Unchanged', improving: 'Getting better', worsening: 'Getting worse', resolved: 'Gone',
  // frequency
  constant: 'All the time', comes_and_goes: 'Comes and goes', episodes: 'In episodes',
  // intensity frame
  current: 'Right now', average: 'On average', worst: 'At its worst',
  // context
  rest: 'At rest', movement: 'When moving', activity: 'During activity', breathing_or_cough: 'Breathing or coughing',
  touch_or_pressure: 'When touched or pressed', meals: 'Around meals', urination: 'When urinating', bowel_movement: 'With bowel movements',
  night_or_morning: 'At night or in the morning',
  reaching_or_lifting: 'Reaching or lifting', bending_or_gripping: 'Bending or gripping', gripping_or_twisting: 'Gripping or twisting',
  walking_or_weight_bearing: 'Walking or standing on it', stairs_or_squatting: 'Stairs or squatting', first_steps: 'First steps or walking',
};

export const label = (id: string) => LABELS[id] ?? id.replace(/_/g, ' ');

/** The JSON wording kept verbatim for anyone reading the data. */
export const SAFETY_STATEMENT =
  'A location, quality, intensity, color or lack of selected red flags never diagnoses, predicts risk or proves safety.';
