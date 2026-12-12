# Body map — 3D, interactive (Member 2)

Holographic 3D body: drag to turn, tap where it hurts → the area is marked and the person describes it: sub-area, side, qualities, associated signs, spreading, optional details. Several places can be added. "Ask Élias about this" sends the description to the assistant. Details: [decision 003](../../../../docs/decisions/003-body-map-catalogue.md).

| File | Role |
|---|---|
| `BodyMap.tsx` | Viewer + side panel (places, sub-areas, laterality, qualities / signs, accessible list, emergency line); `onChange(draft)` |
| `bodyScene.ts` | three.js viewer: loads the model, classifies vertices into regions, hologram shader, picking |
| `faceRegions.ts` | One region per triangle (smoothed borders, un-indexed geometry) + smooth contour of the selected region |
| `CLAUDE-INTEGRATION.md` | Instructions for a teammate's Claude to integrate the body map as-is |
| `regions.ts` | The 17 mesh region keys (durable contract, never renamed) |
| `catalog.ts` | Description catalogue schema 1.0: sub-areas, qualities, signs, laterality, extent, depth… + labels |
| `observation.ts` | Draft of the description (several places, ids only — never a triangle index) |
| `urgent.ts` | Urgent wording and French emergency contacts, kept apart from the catalogue |
| `body-map.css` | Styles |

## Model
`app/public/models/body.glb` — 70k triangles, Draco-compressed, **161 kB**. Generated from the reference image with Hunyuan3D-2.1, cleaned and decimated in Blender (source `.blend` kept outside the repo). Decoder in `app/public/draco/`. Modest version (12/12): genitals smoothed into a mannequin-like shape, buttocks reduced by ~55 % of their protrusion. Leaner pass: muscle relief softened (Taubin smoothing) and limbs ~3 % thinner.

## Female model
`app/public/models/body-female.glb` — 69k triangles, **149 kB**. Reference image generated with FLUX (modest anatomy mannequin), mesh with Hunyuan3D-2.1; in Blender: floor removed, chest and pelvis details smoothed, buttocks reduced (~50 % of the protrusion); slimmed by an inward offset proportional to local thickness (~5 % thinner torso and limbs, head untouched: realistic, not frail). Switch with the **Male / Female** toggle.

## Regions
Computed at load from landmarks measured on the mesh (neck = narrowest slice, crotch = leg split, armpit = arm separation…), so a different body model works without re-painting. Hands resting on the thighs are found from the wrist position, and isolated specks are cleaned by a neighbour-majority pass. Vertex ids are then turned into per-triangle regions with smoothed borders (`faceRegions.ts`), and the selected region is drawn from a mask blurred over ~4 cm of surface: the red area and its thin outline follow a smooth curve instead of the triangle edges. Debug colours: add `?regions` to the URL.
Left / right are the person's sides (their left appears on the viewer's right from the front).

## Use
```tsx
import { BodyMap } from './features/body-map/BodyMap';
<BodyMap />
```
Live: https://signal-elias.web.app

## Storage limit
The BRIEF table `health_observations` has one `body_region_id`: several places cannot be saved as one observation until a relational table exists (proposal in decision 003).
