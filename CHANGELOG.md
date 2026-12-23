# Changelog

## Unreleased

### Changed
- Faster public pages. Entrances and state changes now take about 80-350ms
  (the scroll demos stay scroll-driven). The hero headline and preview animate
  with CSS from first paint instead of waiting for hydration, and scrolling
  settles in about half a second instead of one and a half.
- Inside another page's iframe: no intro animation, native scrolling, canvas
  capped at 1x and drawn only for two seconds after activity or visibility.
- The landing glow is blurred on a small offscreen canvas, so a frame costs a
  fraction of what it did.
- AI drafting no longer uses OpenAI. It calls any OpenAI-compatible endpoint
  (default: OpenRouter's free auto-router) with plain `fetch`, validates the
  output with Zod, retries once, and reports a busy provider clearly. On
  OpenRouter only free models are accepted, so a paid model disables AI
  instead of billing the account. The `openai` dependency was removed.
- Settings: `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_BASE_URL` became
  `PLANNER_AI_API_KEY`, `PLANNER_AI_MODEL`, `PLANNER_AI_BASE_URL`.
- Privacy and Terms describe the optional third-party AI service and the
  built-in templates accurately.
- `/api/health` `database` is now `reachable` or `unreachable` (it was
  `unverified`). Point uptime monitors at the HTTP status.
- Planner "not configured" copy no longer names server environment variables
  in browser-visible text or API errors.
- CI pins the Supabase CLI instead of using `latest`.

### Added
- Planner templates (portfolio site, exam sprint, small event): hand-written
  starting points that work with no AI provider, reviewed and saved through the
  same confirm path.
- Empty Command Center: "Or start from a sample project" saves the first
  template as a real project in one click (idempotent, so a double click creates one project).
- `GET /api/health` now performs a real database round trip in addition to the
  Auth check. It returns 200 only when both succeed and 503 otherwise.

### Fixed
- A malformed project id (for example `/app/projects/new`) shows the
  "Project not found" page instead of a generic error screen.

## 1.0.0-rc1 — 2026-11-07

Release candidate deployed to production: `https://monolith-navy.vercel.app`

### Added
- Ember Obsidian v2 UI system: Fraunces editorial display, Syne workspace
  display/numerals, single metadata style, solid Panel primitive, dark-only
  tokens.
- Full-page 3D monolith journey on the landing page (Three.js/R3F):
  keyframed hero → workflow → tour → CTA payoff, shards and dust, pointer
  parallax, WebGL/reduced-motion/load-time guards.
- Health endpoint (`GET /api/health`).
- Account deletion with full database cascade.
- Privacy Policy and Terms of Service.
- Production deployment on Vercel (free tier) with a provisioned Supabase
  PostgreSQL project (Mumbai, free tier), migrations applied, RLS verified.

### QA
- Playwright e2e: 25/25 local, 3/3 production smoke (signup, core loop,
  account deletion).
- Vitest 40/40, pgTAP 36/36, lint/typecheck/build/CI green.
- Responsive sweep: 10 routes × 7 viewports, zero overflow.
- WCAG 2.2 AA automated audit: 0 critical/serious violations.
- Lighthouse: performance 98, accessibility 100, best practices 100,
  SEO 90; LCP 1.3s, TBT 20ms, CLS 0.

### Fixed
- Stale server-side reads immediately after create (no-store on Supabase
  fetches).
- IntersectionObserver starvation fallback for scroll reveals.
- Service-role admin operations use the legacy JWT key (GoTrue admin routes
  reject asymmetric secret keys).

### Known limitations
- Live AI planner generation requires a production `OPENAI_API_KEY`.
- Password-reset emails require SMTP; accounts use auto-confirm until
  configured.
- Cross-browser verification is Chromium-based; WebKit/Firefox queued.
