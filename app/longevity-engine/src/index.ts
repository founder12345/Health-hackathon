export type * from './types.ts';
export { compareFollowUps, recognizePatterns } from './history.ts';
export { calculateFollowUpCompletion, organizeFollowUps } from './follow-ups.ts';
export { aggregateLongevity } from './analytics.ts';
export { generateConsultationReport } from './report.ts';
export { buildLongitudinalSnapshot } from './snapshot.ts';
export { buildAIContext, type AIContext } from './ai-context.ts';
