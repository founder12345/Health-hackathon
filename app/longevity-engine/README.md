# SIGNAL longevity engine

A dependency-free TypeScript library for descriptive, patient-reported timelines. The shared [entry point](src/index.ts) exports the functions and their [input and output types](src/types.ts). Every calculation is deterministic for the supplied records and cutoff.

| Function | Input and output |
| --- | --- |
| `buildLongitudinalSnapshot(input, asOf, options?)` | `AnalyticsInput` and optional `SnapshotOptions` → `LongitudinalSnapshot` with `dashboard`, `bodyMap`, `timeline`, `recurring`, `followUps`, `reminders`, and `consultationReport`. The default period is monthly. |
| `buildAIContext(snapshot)` | `LongitudinalSnapshot` → `AIContext` with recent observations, precomputed changes, follow-up comparisons, functional readings, source references, and excerpt limits. |
| `recognizePatterns(history, asOf)` | `HistoryInput` → `HistoricalPattern[]` with counts, recurrence, dates, elapsed days, score trends, and unresolved IDs. |
| `compareFollowUps(history, asOf)` | `HistoryInput` → `ObservationProgression[]` with scores, status history, and any conflicting status timestamps. |
| `organizeFollowUps(reminders, asOf)` | `FollowUpReminder[]` → `OrganizedReminders` grouped by schedule and status. |
| `calculateFollowUpCompletion(reminders, asOf)` | `FollowUpReminder[]` → `FollowUpCompletion` with counts and a completion fraction or null. |
| `aggregateLongevity(input, granularity, asOf)` | `AnalyticsInput` → `AnalyticsPoint[]` for weekly, monthly, or yearly charts. |
| `generateConsultationReport(history, asOf, options?)` | `HistoryInput` and optional region and question selection → `ConsultationReport` with a global chronology and per-region summaries. |

`HistoryInput` requires `observations` with stable IDs, canonical region and symptom labels, and recording dates. Check-ins reference the observation ID and carry their own response timestamp. `AnalyticsInput` adds optional reminder, wellness, and completed preventive activity collections. Use empty arrays for profiles without observations.

## Run and integrate

From this directory with Node.js 20 or later:

```sh
npm ci
npm run typecheck
npm test
npm run demo
```

`npm run build` emits JavaScript and declarations in `dist/`. The frontend can import this module through a local package dependency or directly through its TypeScript entry point with Vite. Run `npm run example` to reproduce the [saved output](examples/output.json) for the original [example input](examples/input.json).

```ts
import { buildAIContext, buildLongitudinalSnapshot } from '@signal/longevity-engine';
import { demoProfiles } from '@signal/longevity-engine/demo';

const profile = demoProfiles.find(({ id }) => id === 'A')!;
const snapshot = buildLongitudinalSnapshot(profile.input, profile.asOf, profile.options);
const aiContext = buildAIContext(snapshot);
```

The [fictional fixtures](src/demo.ts) are available through the `./demo` subpath. Profile A follows recurring lower-back discomfort across six weeks. Profile B follows two observations through improvement and reported resolution. Profile C covers six monthly functional check-ins and two completed preventive actions.

## Frontend and AI

- Use `dashboard.periods` for charts and `functionalTrends` for changes between the first and latest populated periods. Show sample counts and leave null averages as gaps. Use `snapshot.recurring` and `snapshot.timeline` for recurrence cards and a unified chronology. Map `bodyMap.bodyRegion` to canonical anatomy labels. Use neutral styling for missing or conflicting latest progression and style recorded progression only from `reportedTrend`. Status counts reflect the last uncontested recorded status, with conflicts available for review.
- Use `snapshot.followUps` for original-to-response comparisons and `snapshot.reminders` for user-selected scheduling. Keep the product's professional-care and emergency guidance independent of reminder timing. Mark demo data as fictional.
- Render `consultationReport.timeline` chronologically, use `regions` for frequency, changes, and functional impact, and pass user-authored questions in `options.consultation.questions`. Display `source: 'patient-reported'` and any clinician findings under a separate app-supplied label. Render notes and questions as text.
- On the server, pass `buildAIContext(snapshot)` to the teammate-owned AI layer as structured data. It includes up to 12 timeline events, six recurring concerns, six follow-up comparisons, and three recent scored periods. Older trend endpoints include source references without repeating their data. Source lists are capped at six items. Use counts to identify omitted data, and use `snapshot.wellnessSources[periodStart]` for full wellness provenance. Timeline references identify source type, original record ID, and parent observation ID. Keep labels and IDs as data in the AI prompt, preserve nulls and `insufficient-data` states, and require summaries to stay descriptive and grounded in the supplied calculations. The excerpt carries neither free-text notes nor consultation questions.

## Backend adapters

Run the engine on records for one authorized profile at a time. Authorization, database access, response persistence, and reminder scheduling belong to Supabase. Preserve the original observation and timestamp each later status change. Use bounded, opaque identifiers from the backend. The product brief proposes the tables below. Confirm the final columns, value mappings, and enum spellings when migrations land.

| Proposed source | Mapping |
| --- | --- |
| `health_observations` + `body_regions` | Supply the stable observation ID and canonical region and symptom labels. Map `created_at` → `observedAt`, `onset_date` → `reportedOnsetAt`, `frequency` → `reportedFrequency`, and `reported_intensity` → `discomfort`. Keep source free text in `note`. |
| `follow_ups` | Map `scheduled_at`, `completed_at`, cancellation time if available, and scheduling status to a reminder. Map a submitted response to a check-in using its actual response time, original observation ID, notes, and reported ratings. Map direct qualitative responses to `reportedTrend` and explicit resolution or reopening to `status`. |
| `functional_checkins` | Map numeric ratings to `WellnessEntry`. Use a consistent higher-is-better scale. Convert numeric daily interference only when its source scale and direction are known. Supply `physicalComfort` when directly recorded. |
| `preventive_actions` | Supply one engagement per completed action using the recorded completion date. Omit planned actions and entries with no completion date. |

## Validation and calculation limits

- Structural errors such as a missing observations array or a non-array optional collection produce a `TypeError`. Invalid cutoffs and unsupported periods produce a `RangeError`. Optional data collections may be omitted or null. Invalid rows are skipped and invalid optional scores become null. Future observations, orphan responses, and responses predating their observation are excluded. The first usable row wins for duplicate IDs within a collection, with check-in IDs scoped to their observation.
- Dates accept calendar dates at midnight UTC and timestamps with explicit offsets. Cutoffs are inclusive and timestamps use millisecond precision. Weeks start Monday in UTC. Elapsed days are whole 24-hour intervals from the first record. Recurrence counts distinct observation IDs matched by region and symptom, ignoring case and surrounding whitespace. Reported frequency comes directly from the person's record.
- Scores range from 0 to 10. Higher discomfort means more discomfort; higher functioning and wellness scores mean higher self-reported ratings. A numeric trend requires two distinct measurement times with non-conflicting scores at the relevant endpoints. Each follow-up metric uses the original score and its latest later scored response. Same-time contradictory status reports preserve the last uncontested status and expose the conflict timestamp. Unresolved is a tracking state until a resolution is recorded.
- Chart points are sparse. A missing metric produces a null average and zero samples. Daily functioning combines distinct entries across observations, check-ins, and wellness records. Adapters should supply each response once. Functional trends compare period averages when at least two periods contain a sample.
- Follow-up completion divides completed reminders by completed plus pending due, and returns null for a zero denominator. Snapshot and chart reminders require a valid referenced observation. Chart points use scheduled period cohorts, so a recorded late completion updates its original period. For historical cancellation, supply `cancelledAt` or construct the reminder status as of the cutoff. Where a cancellation timestamp is absent, the engine uses the supplied status.
- The module supports the fictional hackathon demonstration. Scores, trends, reminder states, and reports describe the submitted records. The engine includes no clinical interpretation or clinical validation.

The [SIGNAL app](../README.md) now uses the shared snapshot through its longitudinal adapter. Follow the [team integration notes](../../docs/team/INTEGRATION.md) for the Alex browser and Supabase demo workflows. The other fictional profiles remain available as library fixtures.
