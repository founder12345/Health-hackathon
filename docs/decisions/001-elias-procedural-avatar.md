# 001 — Élias avatar built procedurally in three.js

**Date:** 2026-12-12 · **Owner:** Member 2

## Context
The assistant needs a 3D bust (senior GP, silver hair, glasses, mist-blue coat over petrol scrubs, stethoscope, open notebook, right hand writing) in the app's bottom-right corner, light enough not to slow the app. The supplied `elias-buste.glb` was empty (0 bytes); the reference was a three.js scene made of raw primitives.

## Decision
Rebuild Élias in code (`app/src/features/assistant/eliasScene.ts`): sculpted single-mesh head (vertex displacement for jaw, nose, lips, sockets, vertex-colour blush), lathe torso with a painted coat texture, swept sleeves/fingers/stethoscope, animated eyelids and eyeballs, live handwriting texture. Lazy-loaded chunk, SVG fallback.

## Consequences
- No asset to download or host; whole avatar ≈ 140 kB gzip including three.js.
- Animation (blink, gaze, breathing, writing) is driven directly, no rig needed.
- Visual changes are code changes (tweak constants in `eliasScene.ts`). A future sculpted GLB can replace `buildElias()` without touching the widget.
- 3D was listed as "not today" in the brief; this is a small, contained exception agreed by Member 2 — the body map itself stays SVG unless the team decides otherwise.
