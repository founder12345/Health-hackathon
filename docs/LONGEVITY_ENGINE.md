# Longevity engine integration

The [engine guide](../app/longevity-engine/README.md) is the function reference. It lists each function's inputs and outputs, a runnable example, validation behavior and limitations. The package exports eight functions from [its public index](../app/longevity-engine/src/index.ts). Consumers should import from that entry point.

The app adapter converts region IDs, observation and follow-up records, timestamps, and wellness ratings into the shared engine types. An explicit `asOf` provides reproducibility. The dashboard reads bucket averages and sample counts; the body map reads reported status; reports preserve dates, selected regions, patient notes and questions. A separate bounded AI projection carries record references and missingness. The engine is dependency-free at runtime and runs in both browser and Edge contexts.

Adopt `buildLongitudinalSnapshot(input, asOf)` for product screens and `buildAIContext(snapshot)` for summaries. Use the existing adapter for UI records; dividing and rescaling ratings independently can change results. Send sparse samples as missing values and keep clinical findings separate. The package's three fictional fixtures are available from the demo subpath. The competition app uses its separate Alex Morgan seed.
