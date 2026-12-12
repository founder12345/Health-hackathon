# 002 — 3D body map with automatic region detection

**Date:** 2026-12-12 · **Owner:** Member 2

## Context
The body map must be precise, recognisable from front and back, clickable by region, light enough for phones. The team asked for a detailed holographic look (translucent muscles, blue glow).

## Decision
- Model generated from the reference image (Hunyuan3D-2.1), cleaned and decimated in Blender to 70k triangles, Draco GLB of 141 kB.
- Regions are not painted by hand: `bodyScene.ts` measures landmarks on the mesh and assigns each vertex to one of 17 regions (paired regions split left/right; chest/upper back and abdomen/lower back split front/back).
- Custom shader: warm muscle fibres where the surface faces the viewer, blue fresnel rim, soft red tint on the selected region (user-reported, not severity).
- Accessible fallback: a plain list of regions under the panel; works without WebGL.

## Consequences
- Swapping the model only needs a normalised GLB (feet at y=0, facing +z, A-pose).
- Pain descriptors live in `regions.ts`; urgent notes point to 112 / 15 and never assess risk.
- This extends the 3D exception of decision 001; the brief's SVG body map is replaced by this viewer if the team agrees.
