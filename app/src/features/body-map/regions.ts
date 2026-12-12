/**
 * Body regions (BRIEF §5A) and the kinds of discomfort people commonly describe
 * there. These are sensation descriptors to help users document what they feel —
 * never diagnoses. Red-flag notes point to urgent care, they do not assess risk.
 */
export type Side = 'left' | 'right' | 'center';

export interface PainType {
  id: string;
  label: string;
  hint: string;
}

export interface RegionInfo {
  key: string;
  label: string;
  view: 'front' | 'back' | 'both';
  painTypes: PainType[];
  /** Shown above the list when some sensations in this area need urgent care. */
  urgent?: string;
}

const P = (id: string, label: string, hint: string): PainType => ({ id, label, hint });

const COMMON = {
  ache: P('ache', 'Dull ache', 'Constant, diffuse, hard to pinpoint'),
  sharp: P('sharp', 'Sharp or stabbing', 'Sudden, precise, often with movement'),
  stiff: P('stiff', 'Stiffness', 'Reduced range of movement, worse after rest'),
  burning: P('burning', 'Burning', 'Hot or raw feeling on or under the skin'),
  tingling: P('tingling', 'Tingling or numbness', 'Pins and needles, reduced feeling'),
  throbbing: P('throbbing', 'Throbbing', 'Pulsing, in rhythm with the heartbeat'),
  cramp: P('cramp', 'Cramp or spasm', 'Muscle tightening you can’t release'),
  swelling: P('swelling', 'Swelling', 'Puffy, tight or warm to the touch'),
  weakness: P('weakness', 'Weakness', 'Less strength or control than usual'),
  radiating: P('radiating', 'Radiating', 'Spreads or travels to another area'),
  tender: P('tender', 'Tender to touch', 'Hurts when pressed'),
  clicking: P('clicking', 'Clicking or locking', 'Catches, clicks or gives way'),
};

export const REGIONS: Record<string, RegionInfo> = {
  head: {
    key: 'head', label: 'Head', view: 'both',
    urgent: 'Sudden, severe “worst ever” headache, or headache with confusion, weakness or trouble speaking: call 112 / 15 now.',
    painTypes: [
      P('throbbing', 'Throbbing', 'Pulsing, often one side'),
      P('pressure', 'Pressure or tight band', 'Squeezing around the forehead or temples'),
      COMMON.sharp,
      P('behind-eyes', 'Behind the eyes', 'Deep ache behind one or both eyes'),
      P('jaw', 'Jaw or face ache', 'Around the jaw joint, cheeks or teeth'),
      P('dizzy', 'With dizziness', 'Light-headed or spinning feeling'),
    ],
  },
  neck: {
    key: 'neck', label: 'Neck', view: 'both',
    painTypes: [COMMON.stiff, COMMON.ache, COMMON.sharp, COMMON.radiating, COMMON.tingling, COMMON.cramp],
  },
  shoulder: {
    key: 'shoulder', label: 'Shoulder', view: 'both',
    painTypes: [COMMON.ache, COMMON.sharp, COMMON.stiff, P('overhead', 'Pain lifting the arm', 'Worse reaching up or behind'), COMMON.clicking, COMMON.weakness],
  },
  upperArm: {
    key: 'upperArm', label: 'Upper arm', view: 'both',
    painTypes: [COMMON.ache, COMMON.cramp, COMMON.tender, COMMON.radiating, COMMON.tingling, COMMON.weakness],
  },
  elbow: {
    key: 'elbow', label: 'Elbow', view: 'both',
    painTypes: [P('outer', 'Outer elbow pain', 'Worse gripping or lifting'), P('inner', 'Inner elbow pain', 'Worse bending the wrist'), COMMON.stiff, COMMON.swelling, COMMON.tingling, COMMON.clicking],
  },
  forearm: {
    key: 'forearm', label: 'Forearm', view: 'both',
    painTypes: [COMMON.ache, COMMON.burning, COMMON.cramp, COMMON.tender, COMMON.tingling, COMMON.weakness],
  },
  hand: {
    key: 'hand', label: 'Wrist & hand', view: 'both',
    painTypes: [COMMON.tingling, COMMON.stiff, COMMON.swelling, P('grip', 'Pain when gripping', 'Holding, typing or twisting'), COMMON.sharp, COMMON.weakness],
  },
  chest: {
    key: 'chest', label: 'Chest', view: 'front',
    urgent: 'Chest pain, pressure or tightness — especially with breathlessness, sweating or pain spreading to the arm or jaw: call 112 / 15 now.',
    painTypes: [P('pressure', 'Pressure or tightness', 'Heavy, squeezing feeling'), COMMON.sharp, COMMON.burning, P('breathing', 'Worse when breathing', 'Hurts on a deep breath or cough'), COMMON.tender, COMMON.ache],
  },
  abdomen: {
    key: 'abdomen', label: 'Abdomen', view: 'front',
    urgent: 'Severe or sudden abdominal pain, a rigid belly, vomiting blood or black stools: seek urgent care (112 / 15).',
    painTypes: [COMMON.cramp, COMMON.burning, P('bloating', 'Bloating', 'Full, swollen, tight'), COMMON.sharp, COMMON.ache, P('after-meals', 'Around meals', 'Changes before or after eating')],
  },
  upperBack: {
    key: 'upperBack', label: 'Upper back', view: 'back',
    painTypes: [COMMON.ache, COMMON.stiff, P('between-blades', 'Between the shoulder blades', 'Deep, central ache'), COMMON.cramp, COMMON.sharp, COMMON.burning],
  },
  lowerBack: {
    key: 'lowerBack', label: 'Lower back', view: 'back',
    urgent: 'Back pain with numbness around the groin, new trouble controlling bladder or bowel, or leg weakness: seek urgent care (112 / 15).',
    painTypes: [COMMON.ache, COMMON.stiff, P('moving', 'Sharp when moving', 'Bending, lifting or getting up'), P('leg', 'Travels down the leg', 'Buttock, thigh or below the knee'), COMMON.cramp, COMMON.tingling],
  },
  hip: {
    key: 'hip', label: 'Hip', view: 'both',
    painTypes: [COMMON.ache, COMMON.stiff, P('groin', 'Groin pain', 'Deep, front of the hip'), P('side-lying', 'Pain lying on that side', 'Outer hip, at night'), COMMON.clicking, COMMON.sharp],
  },
  thigh: {
    key: 'thigh', label: 'Thigh', view: 'both',
    painTypes: [COMMON.ache, COMMON.cramp, COMMON.tender, COMMON.burning, COMMON.tingling, COMMON.weakness],
  },
  knee: {
    key: 'knee', label: 'Knee', view: 'both',
    painTypes: [P('stairs', 'Pain on stairs', 'Going up, down or squatting'), COMMON.swelling, COMMON.stiff, COMMON.clicking, P('giving-way', 'Giving way', 'Feels unstable'), COMMON.sharp],
  },
  calf: {
    key: 'calf', label: 'Calf & shin', view: 'both',
    urgent: 'A swollen, warm, red and painful calf — especially after a long trip or surgery: seek urgent care (112 / 15).',
    painTypes: [COMMON.cramp, COMMON.ache, COMMON.tender, P('shin', 'Shin pain', 'Front of the lower leg, with activity'), COMMON.swelling, COMMON.tingling],
  },
  ankle: {
    key: 'ankle', label: 'Ankle', view: 'both',
    painTypes: [COMMON.swelling, COMMON.sharp, COMMON.stiff, P('unstable', 'Feels unstable', 'Rolls or gives way'), COMMON.ache, COMMON.tender],
  },
  foot: {
    key: 'foot', label: 'Foot', view: 'both',
    painTypes: [P('heel', 'Heel pain', 'Worse with first steps in the morning'), P('arch', 'Arch pain', 'Under the foot'), COMMON.burning, COMMON.tingling, COMMON.swelling, COMMON.sharp],
  },
};

/** Region keys in display order, for the accessible list. */
export const REGION_ORDER = [
  'head', 'neck', 'shoulder', 'upperArm', 'elbow', 'forearm', 'hand', 'chest', 'abdomen',
  'upperBack', 'lowerBack', 'hip', 'thigh', 'knee', 'calf', 'ankle', 'foot',
];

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
