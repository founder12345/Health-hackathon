import { buildAIContext, buildLongitudinalSnapshot } from '@signal/longevity-engine';
import { demoProfiles } from '@signal/longevity-engine/demo';

const snapshotFor = ({ input, asOf, options }) => buildLongitudinalSnapshot(input, asOf, options);
const [recurring, improving, functional] = demoProfiles.map(snapshotFor);
const output = {
  fictional: true,
  A: {
    bodyMap: recurring.bodyMap,
    recurrence: recurring.recurring[0],
    aiContext: buildAIContext(recurring),
  },
  B: {
    statuses: improving.followUps.map(({ observationId, status, discomfort }) => ({ observationId, status, discomfort })),
    completion: improving.dashboard.followUpCompletion,
  },
  C: {
    monthlyMobility: functional.dashboard.periods.map(({ periodStart, wellness, preventiveEngagementCount }) => ({
      periodStart, mobility: wellness.mobility, preventiveEngagementCount,
    })),
    functionalTrends: functional.dashboard.functionalTrends,
  },
};
process.stdout.write(JSON.stringify(output, null, 2) + '\n');
