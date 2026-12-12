# Deployment

For the competition release, use the [demo and offline runbook](DEMO.md). The [app runbook](../app/README.md) is the Vercel configuration reference. Configure Vite with root `app`, build `npm run build` and output `dist`. Hash routes work on static hosting without server rewrites. The browser-only fallback needs neither Supabase nor an AI provider.

For database mode, follow the [Supabase runbook](../supabase/README.md) and [frontend environment example](../app/.env.example). Keep Edge secrets in the approved project. After approval, verify startup, refresh, writes, report and fallback on the target URL. Hosted deployment and live provider verification remain pending.
