/**
 * Urgent-care wording, kept apart from the descriptive catalogue on purpose.
 *
 * - Same regions and same wording as before the catalogue extension: no rule was added or
 *   widened (that needs a reliable source and a clinical review first).
 * - France: 15 (SAMU) and 112; 114 by text / app / video for deaf, hard-of-hearing or
 *   speech-impaired people. Never show UK numbers (999 / 111).
 * - These notes are always shown for the region, whatever the person selects: they never
 *   assess risk, and their absence never means it is safe to wait.
 */
export const URGENT_NOTES: Record<string, string> = {
  head: 'Sudden, severe “worst ever” headache, or headache with confusion, weakness or trouble speaking: call 15 or 112 now.',
  chest: 'Chest pain, pressure or tightness — especially with breathlessness, sweating or pain spreading to the arm or jaw: call 15 or 112 now.',
  abdomen: 'Severe or sudden abdominal pain, a rigid belly, vomiting blood or black stools: seek urgent care (15 or 112).',
  lowerBack: 'Back pain with numbness around the groin, new trouble controlling bladder or bowel, or leg weakness: seek urgent care (15 or 112).',
  calf: 'A swollen, warm, red and painful calf — especially after a long trip or surgery: seek urgent care (15 or 112).',
};

export const EMERGENCY_CONTACTS = {
  line: 'Feeling unwell right now? Call 15 (SAMU) or 112.',
  access: '114: by text, app or video if you are deaf, hard of hearing or cannot speak.',
};
