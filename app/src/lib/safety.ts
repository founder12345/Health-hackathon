// Urgent-symptom screening shown BEFORE any ordinary observation is recorded.
//
// IMPORTANT: these prompts are a hackathon placeholder. They have NOT been
// reviewed by a clinician. Before any real-world use, the list and wording
// must be replaced by professionally reviewed escalation rules.

export interface RedFlag {
  id: string
  label: string
  /** Region ids where this flag is shown. Empty = always shown. */
  regions: string[]
}

export const RED_FLAGS: RedFlag[] = [
  { id: 'breathing', label: 'Severe difficulty breathing', regions: [] },
  { id: 'chest-pressure', label: 'Chest pain, pressure or tightness, possibly spreading to the arm, jaw or back', regions: [] },
  { id: 'stroke', label: 'Sudden weakness or numbness of the face, arm or leg, or difficulty speaking', regions: [] },
  { id: 'faint', label: 'Fainting or loss of consciousness', regions: [] },
  { id: 'bleeding', label: 'Heavy bleeding that will not stop', regions: [] },
  { id: 'trauma', label: 'Injury from a serious fall, accident or blow', regions: [] },
  { id: 'thunderclap', label: 'Sudden, very severe headache unlike any before', regions: ['head', 'neck'] },
  { id: 'fever-neck', label: 'Fever with a stiff neck or a rash that does not fade under pressure', regions: ['head', 'neck'] },
  { id: 'cauda', label: 'Loss of bladder or bowel control, or numbness around the groin or buttocks', regions: ['lower-back', 'hips', 'thighs'] },
  { id: 'abdo-severe', label: 'Sudden, severe abdominal pain, or vomiting blood', regions: ['abdomen', 'chest'] },
  { id: 'leg-swelling', label: 'One leg suddenly swollen, red, warm and painful', regions: ['calves', 'thighs', 'ankles', 'knees'] },
  { id: 'cannot-bear', label: 'Unable to move the limb or bear weight after an injury', regions: ['hips', 'thighs', 'knees', 'calves', 'ankles', 'feet', 'arms', 'elbows', 'wrists-hands', 'shoulders'] },
]

export const redFlagsFor = (regionId: string) => RED_FLAGS.filter((f) => f.regions.length === 0 || f.regions.includes(regionId))

export const EMERGENCY_NUMBERS = [
  { number: '15', label: 'SAMU (medical emergency, France)' },
  { number: '112', label: 'European emergency number' },
  { number: '114', label: 'By text, if you cannot speak or hear' },
]

export const SAFETY_LINE =
  'SIGNAL organises what you record. It does not diagnose, and it does not replace a healthcare professional.'

export const FOLLOWUP_CAVEAT =
  "A follow-up date is a reminder to check in, not advice that it's safe to wait. If something changes or worries you, contact a professional sooner."
