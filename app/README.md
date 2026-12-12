# app/
Frontend: React + TypeScript (Vite).

```powershell
npm install
npm run dev     # http://localhost:5173
npm run build
```

- `src/App.tsx` — temporary shell (navigation from BRIEF §10), fictional demo data
- `src/features/<feature>/` — one folder per feature, each with its own README
  - `assistant/` — Élias, 3D corner companion + chat (Member 2)
  - `body-map/` — 3D holographic body, clickable regions + pain types (Member 2)
- `agent.html` + `src/agent-main.tsx` — share page (body map + Élias), deployed with `npm run deploy:agent`
