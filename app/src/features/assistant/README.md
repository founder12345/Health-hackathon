# Assistant — Élias (Member 2)

Integrating elsewhere? Give `CLAUDE-INTEGRATION.md` (+ this folder) to your Claude.

3D bust companion living in the bottom-right corner. Click it to open the chat.

| File | Role |
|---|---|
| `AssistantWidget.tsx` | Corner widget: bust, greeting bubble, chat panel, moods |
| `EliasAvatar.tsx` | Lazy-loads the 3D scene, SVG fallback while loading / no WebGL |
| `eliasScene.ts` | Procedural three.js bust + idle animation (no GLB file) |
| `EliasFallback.tsx` | Flat SVG stand-in |
| `assistantService.ts` | Answers: emergency detection + local safe answers or server endpoint |
| `assistant.css` | Self-contained styles (no Tailwind dependency) |

## Use
```tsx
import { AssistantWidget } from './features/assistant/AssistantWidget';
<AssistantWidget />   // once, at app root
```

## Moods (drive the animation)
`idle` breathing + blinks, eyes follow the pointer then return to the user · `listening` while the user types (head tilt) · `noting` while waiting for an answer (looks down, pen writes, notes grow) · `speaking` after an answer (small nods). `prefers-reduced-motion` → single still frame.

## Backend contract (Member 3)
Set `VITE_ASSISTANT_ENDPOINT` to a Supabase Edge Function URL.
- Request: `POST { messages: { role: 'user' | 'assistant', text: string }[] }`
- Response: `{ reply: string, links?: { label: string, href: string }[] }`
- The LLM key stays in the function. System prompt must follow BRIEF §5C (no diagnosis, no probabilities, no medication, no invented references).
- Emergency wording is caught client-side **before** any network call and always shows 112 / 15 / 3114.
Without the variable, a local non-diagnostic knowledge base answers (demo always works offline).

## Budget
Widget size: 104 × 132 px (92 × 116 on phones). Élias chunk: ~530 kB min / ~140 kB gzip (three.js included), loaded after first paint. ~45k triangles, 30 fps cap, paused when hidden or offscreen, pixel ratio ≤ 2.

## Share page
Standalone page with Élias only: **https://signal-elias.web.app** (Firebase project `overnight-hack`, site `signal-elias`).

```powershell
npm run deploy:agent
```
Entry: `app/agent.html` → `src/agent-main.tsx` (chat open on arrival), config `vite.agent.config.ts`, output `dist-agent/`.
