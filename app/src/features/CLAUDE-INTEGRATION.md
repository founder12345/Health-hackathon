# Integrate SIGNAL's 3D front-end — instructions for Claude Code

You are integrating two finished features of SIGNAL into this app. Reproduce them **exactly**: do not redesign, restyle, rename or "improve" anything.

| Feature | What it is | Detailed guide in this package |
|---|---|---|
| **Body map** | Holographic 3D body (male / female). Tap where it hurts → the area is marked, the person describes it (sub-area, side, qualities, associated signs) and can add several places. Never diagnoses. | `src/features/body-map/CLAUDE-INTEGRATION.md` |
| **Élias** | Small 3D doctor bust (104 × 132 px) living in the bottom-right corner; click → chat with safe, non-diagnostic answers and an emergency guard. | `src/features/assistant/CLAUDE-INTEGRATION.md` |

They talk through one window event: the body map's "Ask Élias about this" button calls `askEliasAbout()` (`src/features/assistant/bridge.ts`), Élias listens and answers. Each works alone too.

Expected look: `preview-body-map-male.jpg`, `preview-body-map-female.jpg`, `src/features/assistant/preview.jpg`. Live reference: https://signal-elias.web.app

## 1. Requirements
React 18 or 19 + TypeScript, a bundler with dynamic `import()` (Vite / Lovable OK), WebGL2.

## 2. Install
```bash
npm install three@^0.180.0
npm install -D @types/three@^0.180.0
```

## 3. Copy the files
The package mirrors the project layout: copy `src/` and `public/` over the project root, keeping every path and file name (imports are relative).

```
src/features/assistant/   AssistantWidget.tsx, EliasAvatar.tsx, EliasFallback.tsx, eliasScene.ts,
                          assistantService.ts, assistant.css, bridge.ts
src/features/body-map/    BodyMap.tsx, bodyScene.ts, faceRegions.ts, regions.ts, catalog.ts, observation.ts,
                          urgent.ts, body-map.css
public/models/            body.glb (male), body-female.glb (female)   → served at /models/
public/draco/             draco_decoder.js, draco_decoder.wasm, draco_wasm_wrapper.js → served at /draco/
```

## 4. Render
```tsx
import { BodyMap } from './features/body-map/BodyMap';
import { AssistantWidget } from './features/assistant/AssistantWidget';

// on the "Where does it hurt?" screen:
<BodyMap />

// once, at the app root, outside any route that unmounts (last child):
<AssistantWidget />
```

## 5. Framework notes
- **Next.js:** `'use client';` at the top of `BodyMap.tsx`, `AssistantWidget.tsx`, `EliasAvatar.tsx`; load both with `dynamic(() => import(...), { ssr: false })`.
- **Not served from the domain root:** update `MODELS` in `BodyMap.tsx` and `setDecoderPath` in `bodyScene.ts`.
- **No `import.meta.env` (non-Vite):** replace the `VITE_ASSISTANT_ENDPOINT` line in `assistantService.ts` with the project's env access.
- **Models changed later:** bump `?v=` in `MODELS` (browsers cache the .glb).

## 6. Real AI answers (optional, member 3's backend)
Set `VITE_ASSISTANT_ENDPOINT`. Request `POST { messages: { role: 'user' | 'assistant', text: string }[] }` → response `{ reply: string, links?: { label, href }[] }`. Keep the LLM key server-side; the system prompt must forbid diagnoses, probabilities, medication advice and invented references. Emergency wording is caught client-side first (112 / 15 / 3114). Without an endpoint, built-in answers keep the demo working offline.

## Do not
- Edit `bodyScene.ts`, `faceRegions.ts`, `eliasScene.ts`, or the colours / sizes in the two CSS files.
- Swap the models for another mesh without checking `?regions` (regions are measured on the mesh).
- Add diagnoses, probabilities or disease names anywhere; remove the "not a diagnosis" line, urgent notes, emergency guard or "not a doctor" lines.
- Load three.js eagerly: keep the dynamic `import('./bodyScene')` and `import('./eliasScene')`.
- Commit secrets; use synthetic data only.

## Verify before saying it works
- `npm run build` passes; three.js sits in lazy chunks; no 404 on `/models/*.glb` or `/draco/*`; no console errors.
- Body appears in under 2 s; tap chest → "Chest · middle" with its urgent note; tap a knee → both places listed; Back → lower back lights only its area; Male / Female keeps the places.
- Several places can't be saved in one `health_observations` row yet (one `body_region_id`): see docs/decisions/003 before wiring storage.
- `?regions` in the URL colours every region (arms separate from torso, hands from thighs).
- Élias visible bottom-right at 104 × 132 px; click opens chat; "I have chest pain" shows the emergency message.
- "Ask Élias about this" on a selected area opens the chat with a question about it.
- `prefers-reduced-motion: reduce` → Élias is a still image.
