# Integrate Élias — instructions for Claude Code

You are integrating **Élias**, the 3D health-companion mascot of SIGNAL, into this project. Reproduce it **exactly**: do not redesign, restyle or "improve" it.

## What it is
A small 3D bust (104 × 132 px, 92 × 116 on phones) fixed in the bottom-right corner. Click → chat panel. Senior GP, silver hair, warm thin glasses, mist-blue coat, petrol-green scrubs, stethoscope, open notebook, right hand writing. Built in code with three.js (no GLB). `preview.jpg` shows the expected look (enlarged).

## Files (copy as-is into `src/features/assistant/`)
| File | Role |
|---|---|
| `AssistantWidget.tsx` | The corner widget (bust + greeting bubble + chat) — the only component to render |
| `EliasAvatar.tsx` | Lazy-loads the 3D scene, SVG fallback while loading or without WebGL |
| `eliasScene.ts` | The 3D model + animation. **Do not edit**: every constant defines the look |
| `EliasFallback.tsx` | SVG stand-in |
| `assistantService.ts` | Answers: emergency detection + safe local answers, or a server endpoint |
| `assistant.css` | Self-contained styles (no Tailwind needed, prefixed `.elias-`) |
| `bridge.ts` | `elias:ask` window event: lets the body map (or any feature) hand a question to Élias |

## Steps
1. Requirements: React 18 or 19 + TypeScript, bundler with dynamic `import()` (Vite / Lovable OK).
2. Install: `npm install three@^0.180.0` and `npm install -D @types/three@^0.180.0` (three ≥ 0.163 is required).
3. Copy the seven files above into `src/features/assistant/` (keep file names; imports are relative).
4. Render it **once**, at the app root, outside any route/layout that unmounts:
   ```tsx
   import { AssistantWidget } from './features/assistant/AssistantWidget';
   // inside the root component's JSX, last child:
   <AssistantWidget />
   ```
   `<AssistantWidget defaultOpen />` opens the chat on arrival (used for a standalone share page).
5. Next.js only: put `'use client';` at the top of `AssistantWidget.tsx` and `EliasAvatar.tsx`, and load the widget with `dynamic(() => import(...), { ssr: false })`.
6. If `import.meta.env` is not available (non-Vite), replace the line reading `VITE_ASSISTANT_ENDPOINT` in `assistantService.ts` with the project's env access.

## Do not
- Change colours, sizes, camera, lights, eyes or proportions in `eliasScene.ts` / `assistant.css`.
- Replace the notebook with a phone/tablet, add legs, add auto-rotation.
- Remove the emergency guard or the "not a doctor / not medical advice" lines.
- Load three.js eagerly (keep the dynamic `import('./eliasScene')`).

## Optional: real AI answers
Set `VITE_ASSISTANT_ENDPOINT` (e.g. a Supabase Edge Function URL).
- Request: `POST { messages: { role: 'user' | 'assistant', text: string }[] }`
- Response: `{ reply: string, links?: { label: string, href: string }[] }`
- Keep the LLM key server-side. The system prompt must forbid diagnoses, probabilities, medication advice and invented references.
- Emergency wording is caught client-side before any network call (112 / 15 / 3114).
Without it, built-in non-diagnostic answers keep the demo working offline.

## Verify before saying it works
- Bust visible bottom-right at 104 × 132 px, transparent background, no console errors.
- Click opens the chat; a suggestion returns an answer; "I have chest pain" shows the emergency message.
- Build output: three.js is in its own lazy chunk (~140 kB gzip).
- `prefers-reduced-motion: reduce` → still image, no animation.

Live reference: https://signal-elias.web.app
