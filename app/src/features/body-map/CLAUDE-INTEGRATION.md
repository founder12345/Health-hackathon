# Integrate the SIGNAL body map — instructions for Claude Code

You are integrating the **SIGNAL 3D body map** into this project. Reproduce it **exactly**: do not redesign, restyle or "improve" it.

## What it is
A holographic 3D human body (blue fresnel rim, warm muscle fibres, slow scan line). Drag to turn, **tap where it hurts** → that area turns soft red with a thin light outline that follows a smooth curve, and a side panel lists the kinds of discomfort people describe there (descriptors only, never diagnoses). Front / Back buttons, Male / Female toggle (male by default), and an accessible "Choose from a list instead" fallback. `preview.jpg` shows the expected look.

## Files
| Package path | Copy to | Role |
|---|---|---|
| `src/features/body-map/BodyMap.tsx` | `src/features/body-map/` | The component to render (viewer + side panel) |
| `src/features/body-map/bodyScene.ts` | `src/features/body-map/` | three.js viewer: loading, region classification, hologram shader, picking. **Do not edit** |
| `src/features/body-map/faceRegions.ts` | `src/features/body-map/` | Per-triangle regions + smooth selection contour. **Do not edit** |
| `src/features/body-map/regions.ts` | `src/features/body-map/` | The 17 mesh region keys. **Do not rename** |
| `src/features/body-map/catalog.ts` | `src/features/body-map/` | Description catalogue (sub-areas, qualities, signs, laterality…). Labels can be translated, ids must stay |
| `src/features/body-map/observation.ts` | `src/features/body-map/` | Description draft (several places, ids only) + sentence for Élias |
| `src/features/body-map/urgent.ts` | `src/features/body-map/` | Urgent wording + emergency contacts (15 / 112 / 114). Do not widen without clinical review |
| `src/features/body-map/body-map.css` | `src/features/body-map/` | Self-contained styles (prefixed `.bm-`, no Tailwind needed) |
| `src/features/assistant/bridge.ts` | `src/features/assistant/` | "Ask Élias about this" → fires a `elias:ask` window event. Keep it even without Élias (the button then does nothing) |
| `public/models/body.glb` | `public/models/` | Male model, Draco, 161 kB (loaded as `body.glb?v=4`: bump `?v=` when a model changes) |
| `public/models/body-female.glb` | `public/models/` | Female model, Draco, 149 kB |
| `public/draco/*` (3 files) | `public/draco/` | Draco decoder, served at `/draco/` |

## Steps
1. Requirements: React 18 or 19 + TypeScript, bundler with dynamic `import()` (Vite / Lovable OK), WebGL2.
2. Install: `npm install three@^0.180.0` and `npm install -D @types/three@^0.180.0`.
3. Copy every file to the path in the table (keep names; imports are relative).
4. The models must be served at `/models/body.glb` and `/models/body-female.glb`, the decoder at `/draco/`. If the app is not served from the domain root, update `MODELS` in `BodyMap.tsx` and the decoder path in `bodyScene.ts` (search `setDecoderPath`).
5. Render it where the "Where does it hurt?" step lives:
   ```tsx
   import { BodyMap } from './features/body-map/BodyMap';
   <BodyMap onChange={(draft) => {/* catalogue ids: places, sides, qualities… — wire to the questionnaire */}} />
   ```
   `onChange` is optional. One observation row holds one region today: do not claim to save several places until an `observation_locations` table exists (docs/decisions/003).
   It fills its container's width; on screens under 900 px the panel goes under the body.
6. Next.js only: `'use client';` at the top of `BodyMap.tsx`, and load it with `dynamic(() => import(...), { ssr: false })`.
7. If Élias (the assistant) is also integrated, it already listens to `elias:ask`; nothing else to wire.

## Do not
- Change shader colours, camera, lights, region landmarks or smoothing constants in `bodyScene.ts` / `faceRegions.ts`.
- Replace the models with another mesh without checking `?regions` (regions are measured on the mesh).
- Add diagnoses, probabilities or disease names to `regions.ts`: only words people use to describe a feeling.
- Remove the "not a diagnosis" line or the urgent notes (chest, head…).
- Load three.js eagerly (keep the dynamic `import('./bodyScene')`).

## Verify before saying it works
- The body appears in under 2 s, no console errors, no 404 on `/models/*.glb` or `/draco/*`.
- Tap the chest → "Chest · middle" in the panel, soft red area with a smooth outline, urgent note shown.
- Tap a knee after that → both places listed; × removes one without touching the other.
- Sub-area, side, qualities and signs toggle independently; "Pelvis or groin" / "Other" add a place without highlighting the model.
- Tap a knee, a hand, then Back → lower back: each lights up only its own area.
- Male / Female switches the model and keeps the selection.
- `?regions` in the URL colours every region: borders follow the body (arms separate from the torso, hands separate from the thighs).
- Build output: three.js is in its own lazy chunk.

Live reference: https://signal-elias.web.app
