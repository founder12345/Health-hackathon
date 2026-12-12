# Integration notes

## Base version
Team decision (Walker): **the `feat/mvp-walker` build in `app/` is the base version of SIGNAL**, including its body map. Other branches integrate into it rather than replace it. Changes to shared screens should extend these components, not replace them.

The body map lives in one file, `app/src/components/BodyFigure.tsx`. All other code uses it through this contract:

```ts
// app/src/components/BodyFigure.tsx
type BodyView = 'front' | 'back'
type Side = 'left' | 'right' | 'both' | 'center'
type ObservationStatus = 'active' | 'improving' | 'resolved'

<BodyFigure
  view={BodyView}
  // key = regionId, or `${regionId}:${'left'|'right'}` for bilateral regions
  status={Record<string, ObservationStatus>}
  selected={{ regionId: string; side?: Side } | null}
  onSelect={(regionId: string, side: Side) => void}   // omit = read-only thumbnail
  compact={boolean}                                  // small thumbnail on Overview
  className={string}
/>

useRegionStatus(observations) // builds the `status` map above
```

Region ids (also seeded in `supabase/migrations/0001_init.sql`):
`head, neck, shoulders, arms, elbows, wrists-hands, chest, abdomen, upper-back, lower-back, hips, thighs, knees, calves, ankles, feet`.

### Proposing an alternative body map (e.g. a 3D version)
1. Keep the export names `BodyFigure` and `useRegionStatus`, and the props above. If his component has a different API, wrap it in `BodyFigure.tsx`.
2. Map his region identifiers to the ids above, and call `onSelect(regionId, side)` on click.
3. Colour regions from `status` (user-reported progression, not severity): `STATUS_META` in `app/src/components/ui.tsx`.
4. Used in: `pages/BodyMapPage.tsx` (main map, interactive) and `pages/Overview.tsx` (two compact thumbnails).

## Screens in the base version
Overview dashboard · Body Map page shell (region panel, history, list view, check-in modal) · Check-in questionnaire with urgent-symptom screen · Health Timeline · Follow-Ups (+ simulated time, notifications) · Functional health dashboard · Preventive Care · Reports (consultation summary, print/PDF) · Settings (export/import/delete, demo reset).

Other branches add to these screens rather than replace them. Shared data lives in `app/src/lib/store.tsx`, so both versions can read the same records.
