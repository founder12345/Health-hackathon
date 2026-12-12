# SIGNAL

**Understand your body today. Protect your health tomorrow.**

AI-powered longevity platform: an interactive body map that becomes a living, longitudinal health record. Hackathon proof of concept by Conditra Hacks — synthetic data only, not a medical device.

## Quick start

<img src="app/public/favicon.svg" width="36" alt="SIGNAL mark">

Health observations can be hard to recall across appointments. SIGNAL connects dated records, follow-ups and daily-function ratings to help people discuss changes in mobility and independence over time. The demo presents patient-reported trends and printable reports for a fictional profile.

```sh
cd app
npm ci
npm run dev
npm run lint
npm test
npm run build
```

Use Node 24. The browser demo needs no service variables. Optional Supabase and AI settings are documented in the [environment example](app/.env.example). React, TypeScript, Tailwind and Vite serve the UI. A deterministic engine powers the charts and reports; Supabase Auth, PostgreSQL and an Edge Function support optional server mode. [Architecture](docs/ARCHITECTURE.md)

## Where to find things
| I want… | Go to |
|---|---|
| The product brief (source of truth) | [docs/product/BRIEF.md](docs/product/BRIEF.md) |
| Who does what, which branch | [docs/team/ROLES.md](docs/team/ROLES.md) |
| What's been done | [docs/team/PROGRESS.md](docs/team/PROGRESS.md) |
| Release status and test evidence | [docs/team/READINESS.md](docs/team/READINESS.md) |
| Competition demo and backup | [docs/DEMO.md](docs/DEMO.md) |
| Technical overview for judges | [docs/team/JUDGES.md](docs/team/JUDGES.md) |
| Why we chose X | [docs/decisions/](docs/decisions/) |
| Frontend code | [app/](app/) |
| Longitudinal engine and integration contract | [app/longevity-engine/](app/longevity-engine/) |
| Database & Edge Functions | [supabase/](supabase/) |
| Design system, mockups, assets | [design/](design/) |
| Utility scripts | [scripts/](scripts/) |
| Rules for AI agents | [AGENTS.md](AGENTS.md) |
| Engineering handover and remaining work | [docs/HANDOVER.md](docs/HANDOVER.md) |

## Workflow
- `main` = tested, demo-ready code only.
- One feature branch per member (see ROLES).
- Never commit secrets (`.env` is ignored).
