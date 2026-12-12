# SIGNAL

**Understand your body today. Protect your health tomorrow.**

AI-powered longevity platform: an interactive body map that becomes a living, longitudinal health record. Hackathon proof of concept by Conditra Hacks — synthetic data only, not a medical device.

## Where to find things
| I want… | Go to |
|---|---|
| The product brief (source of truth) | [docs/product/BRIEF.md](docs/product/BRIEF.md) |
| Who does what, which branch | [docs/team/ROLES.md](docs/team/ROLES.md) |
| What's been done | [docs/team/PROGRESS.md](docs/team/PROGRESS.md) |
| Why we chose X | [docs/decisions/](docs/decisions/) |
| Frontend code | [app/](app/) |
| 3D body map (tap where it hurts) | [app/src/features/body-map/](app/src/features/body-map/) · live: https://signal-elias.web.app |
| Élias, the 3D assistant | [app/src/features/assistant/](app/src/features/assistant/) · live: https://signal-elias.web.app |
| Integrate body map + Élias into another app (guide for Claude Code) | [app/src/features/CLAUDE-INTEGRATION.md](app/src/features/CLAUDE-INTEGRATION.md) · zip: `bash scripts/package-integration.sh` |
| Database & Edge Functions | [supabase/](supabase/) |
| Design system, mockups, assets | [design/](design/) |
| Utility scripts | [scripts/](scripts/) |
| Rules for AI agents | [CLAUDE.md](CLAUDE.md) |

## Workflow
- `main` = tested, demo-ready code only.
- One feature branch per member (see ROLES).
- Never commit secrets (`.env` is ignored).
