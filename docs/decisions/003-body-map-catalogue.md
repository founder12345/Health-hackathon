# 003 — Body map description catalogue (sub-areas, laterality, several places)

**Date:** 2026-12-12 · **Owner:** Member 2 · Extends [002](002-body-map-3d.md)

## Context
After a tap, people need to say more than "knee": which part, which side, what it feels like, what else they notice, and sometimes several places at once. A descriptive catalogue (schema 1.0) was provided for this. The 3D mesh only knows 17 large regions.

## Decision
- **17 mesh keys unchanged** (`regions.ts`). They stay the contract between the viewer and the app.
- **Catalogue in `catalog.ts`** (schema 1.0, atlas `signal-body-atlas-1`): sub-areas, qualities, associated signs, laterality, extent, depth, progression, frequency, intensity frame, context, plus three text-only choices (`pelvis_text_only`, `multiple_or_diffuse`, `other_unknown`).
- **Sub-areas are choices offered after the tap**, never detected by the mesh. Text-only choices are never drawn or highlighted on the model.
- **Laterality is the person's own choice** (left / right / both sides / middle / not sure; "doesn't apply" for text-only), for every region including the trunk, and independent of the camera view. The tap only pre-fills it (paired region side, or which side of the midline the tap landed on).
- **Several places**: each tap or list choice adds a place; tapping an existing place reopens it; nothing is removed except with its ×.
- **Pain qualities are separate from associated signs** (tingling, numbness, weakness, stiffness, swelling…). Region-specific descriptors are sorted into quality / sign / context / spreading; descriptors that only name a place are covered by sub-areas.
- **Colour = the place being described.** Never intensity, risk or urgency. Optional 0–10 intensity never changes the display.
- **Urgent wording is kept apart** in `urgent.ts`, same regions and wording as before (no rule added or widened without a reliable source and clinical review). French contacts: 15, 112, and 114 for deaf / hard-of-hearing / speech-impaired people. No 999 / 111.
- **Accessibility**: the list (keyboard, no drag needed) adds places too and opens by itself when WebGL is unavailable; Front / Back buttons replace the drag-to-turn gesture.

## Storage limit (not solved here)
The BRIEF data model has **one `body_region_id` per `health_observations` row**, so a multi-place description cannot be saved as one observation today. Until the backend adds a relational table, the UI does not claim to save several places. Proposed migration (for member 3, not created):

```sql
create table observation_locations (
  id uuid primary key default gen_random_uuid(),
  observation_id uuid not null references health_observations(id) on delete cascade,
  region_id text not null,            -- catalogue id: 17 mesh keys or text-only ids
  subregion_id text,
  laterality text not null,           -- left | right | bilateral | midline | not_applicable | unknown
  extent text, depth text,
  qualities text[] not null default '{}',
  associated_symptoms text[] not null default '{}',
  reported_intensity smallint check (reported_intensity between 0 and 10),
  intensity_frame text,
  radiation boolean, radiation_to text, notes text,
  atlas_version text not null, body_model_version text
);
```
Never store a mesh triangle / face index as a location: ids only (`observation.ts` → `toObservation()`). If finer geometry is added later, bump `ATLAS_VERSION`.

## Consequences
- `BodyMap` exposes `onChange(draft)` with catalogue ids, ready for the questionnaire and storage layers.
- `regions.ts` no longer carries pain types or urgent notes (moved to `catalog.ts` / `urgent.ts`).
- UI copy stays in English like the rest of the app; ids are language-neutral.
