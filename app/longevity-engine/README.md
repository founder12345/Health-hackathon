# SIGNAL longevity engine

A dependency-free TypeScript library for descriptive, patient-reported longitudinal data. The six public functions and their shared input/output types are exported from [src/index.ts](src/index.ts).

| Function | Output |
| --- | --- |
| `recognizePatterns(history, asOf)` | Observation counts, recurrence, first and last recorded dates, elapsed days, score trends, and unresolved IDs by region and symptom |
| `compareFollowUps(history, asOf)` | One chronological progression per observation, with original-to-latest score changes and status |
| `organizeFollowUps(reminders, asOf)` | Existing user-selected reminders grouped by schedule and status |
| `calculateFollowUpCompletion(reminders, asOf)` | Counts and a completion fraction from 0 to 1 |
| `aggregateLongevity(input, granularity, asOf)` | Weekly, monthly, or yearly chart points with counts, averages, and sample counts |
| `generateConsultationReport(history, asOf, options?)` | Patient-reported report sections, scoped to selected regions and populated with user-provided questions |

## Run the demo and checks

From this directory with Node.js 20 or later:

```sh
npm ci
npm run typecheck
npm test
npm run example
```

`npm run build` emits ESM and declarations in `dist/`. The demo uses [fictional input](examples/input.json) for Alex, age 45. The [example output](examples/output.json) shows selected results from the six public functions.

## Integration before merge

1. **Backend and scheduling.** Use caller-supplied records for a single authorized profile. Keep persistence and reminder scheduling with Supabase. Confirm stable IDs, canonical body-region and symptom labels, nullable fields, score scales, and lifecycle values against the migrations. Use the same ID across a scheduled reminder and its related backend record where appropriate. Keep the original observation snapshot and timestamped status changes so historical reports can be reproduced.
2. **Frontend and AI.** Import the functions and types from the module entry point. Use the results for timelines, charts, and summaries. For chart rendering leave nulls as gaps and show sample counts. For report rendering display the `patient-reported` source and keep any professional findings in a separately labeled section supplied by the app. Collect questions from the user and pass them through `options.questions`. Display reminder times as record-keeping selections, independent of the app's professional-care and emergency guidance.
3. **End-to-end check.** Once the app and schema land, pass Alex's fixture through the real adapters, then verify the timeline, reminder response, chart, and report export. The module tests exercise the proposed contract. The project still needs the real adapters and UI wiring.

The product brief sketches these tables. Confirm the final column names and scales with the backend owner.

| Proposed source | Mapping |
| --- | --- |
| `health_observations` + `body_regions` | Map `id`, canonical region/symptom, `created_at` → `observedAt`, `onset_date` → `reportedOnsetAt`, `frequency` → `reportedFrequency`, and `reported_intensity` → `discomfort`. Keep free text in `note`. Map recorded resolution status explicitly. |
| `follow_ups` | Map existing `scheduled_at`, `completed_at`, and lifecycle status to reminders. Map a submitted response to a `CheckIn` using its actual response time, original observation ID, notes, and reported ratings. Map qualitative progression to `reportedTrend` and an explicit resolution to `status`. |
| `functional_checkins` | Map ratings to `WellnessEntry`. Use a consistent higher-is-better scale for functioning and the other wellness ratings. Convert numeric daily interference only when its scale and direction are known. Supply `physicalComfort` when directly recorded. |
| `preventive_actions` | Supply one engagement per completed action using the recorded completion date. Omit planned actions and entries with no completion date. |

## Calculation rules

- Supply an explicit `asOf`. The library accepts calendar dates at midnight UTC and timestamps with explicit offsets. The cutoff is inclusive. Invalid cutoffs throw `RangeError`; invalid record dates, future observations and check-ins, orphan check-ins, and check-ins dated before their observation are skipped. The first usable row wins for a duplicate ID within its collection. Check-in IDs are scoped to their observation. Tied timestamps preserve incoming order within each timeline.
- Matching trims labels and ignores case. Recurrence requires at least two unique observation IDs for the same region and symptom. Frequencies count records, while `reportedFrequency` stores the person's description. Elapsed days are whole 24-hour intervals from the first record.
- Scores are optional numbers from 0 through 10. Higher discomfort means more discomfort; higher functioning and wellness scores indicate higher self-reported functioning or wellness. A pattern compares the earliest and latest available scores across that pattern's history. A follow-up compares the original score with the latest scored response, independently for each metric. Missing values yield an insufficient-data trend when a comparison cannot be made. The person's qualitative response is preserved separately. The latest explicitly reported status wins, with unresolved as the default until resolution is recorded.
- Reminders come from the caller. A completed reminder requires a valid completion timestamp at or before the cutoff; otherwise it is presented as pending. Cancellation reflects the supplied snapshot, so callers should provide the appropriate cancellation state for historical views. Completion is completed divided by completed plus pending due. The rate is null when that denominator is zero.
- Chart periods use UTC and weeks start Monday. Only periods with records appear. An average represents its recorded samples and is null with zero samples. Daily functioning combines distinct entries across observations, check-ins, and wellness records. Adapters should supply each response once. The chart assigns reminders to their scheduled period up to the cutoff and carries late completion back to that cohort once recorded.
