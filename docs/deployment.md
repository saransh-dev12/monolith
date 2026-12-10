# Deployment guide

Target: any Next.js host (Vercel is the reference path). The UI branch
(`ui/ember-obsidian-v2`) ships the finalized Ember Obsidian v2 design —
dark-only, Fraunces/Syne type, hero 3D journey. No new environment
variables were introduced by the UI work.

## 0. Preflight (all done locally)

- `npm run lint`, `npm run typecheck`, `npm test` (40 unit tests),
  `npm run build` — all green on this branch.
- Production build output verified; three.js is lazy-loaded and only
  fetched on the marketing route.

## 1. Production Supabase project

1. Create a dedicated production project (do **not** reuse local/staging).
2. Apply migrations with the Supabase CLI against production:
   `supabase db push --linked` (review the plan first — the latest
   migration drops the old planner-quota RPC signatures, so coordinate
   with the app rollout; see `docs/v1-release-readiness.md`).
3. **Never** run `supabase/seed.sql` against production — it contains the
   demo accounts (`demo@monolith.local` / `second@monolith.local`).
4. Verify RLS: the pgTAP suite (`supabase/tests`) is the reference for
   expected policies; smoke-test cross-user denial with two real accounts.

## 2. Environment variables (host dashboard)

| Variable | Notes |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Production project URL (public). |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable anon/publishable key (public; RLS is the guard). |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only. Planner quota + account admin. Never expose. |
| `PLANNER_AI_API_KEY` | Server-only, optional. Free OpenRouter key; leave empty for templates only. |
| `PLANNER_AI_MODEL` | Optional comma-separated free model ids tried in order. Empty uses the built-in free list. Paid OpenRouter models are ignored. |
| `PLANNER_AI_BASE_URL` | Optional OpenAI-compatible base URL. |
| `PLANNER_DAILY_LIMIT` | Per-user daily drafts, 1–50. |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin, e.g. `https://monolith.example.com` — used for auth redirects and metadata. |

Local reference: `.env.example`.

## 3. Auth allowlist

In the Supabase dashboard → Auth → URL configuration: set Site URL to
`NEXT_PUBLIC_SITE_URL` and add `<site>/auth/callback` to redirect URLs.
Then verify signup → (email confirm if enabled) → sign-in → session
refresh → sign-out on production.

## 4. Deploy (Vercel reference path)

1. Import the repo, framework auto-detects Next.js. Build command
   `npm run build`, no custom output dir.
2. Add every variable from §2 (production scope).
3. Deploy, then run the release smoke tests from
   `docs/v1-release-readiness.md`: user isolation, project/task/milestone
   CRUD, board status persistence, dashboard accuracy, planner template
   save and retry paths (with disposable data, cleaned afterwards).
4. Performance/UX spot checks: landing 3D journey (WebGL + reduced-motion
   fallback), dashboard, board drag, mobile 390 px, zero console errors.

## 5. Still open before tagging v1.0

- Live AI drafting exercised once with a free OpenRouter key (provider cap: about 50 requests per day on a free account).
- Large-account list/chart verification (200-row API cap exercised only
  in CI).
- Reconcile remaining checkboxes in `docs/v1-release-readiness.md`, then
  tag.

## 6. Keeping the free AI models working

AI drafting uses OpenRouter's free models, and those change without notice: on
2026-12-01 `particle-ai/particle-1:free` became paid a few hours after it had
passed testing. The code never calls a paid model (see `isFreeModel` in
`src/lib/ai/planner.ts`), so a model leaving the free tier makes it fail over to
the next one, not cost money. To refresh the list:

1. List the models that are free right now:
   `curl -s https://openrouter.ai/api/v1/models | jq -r '.data[] | select(.pricing.prompt=="0" and .pricing.completion=="0") | .id'`
2. Try a candidate with a real planner request and check that it returns a plan
   that passes the schema in `src/lib/planner/template-schema.ts`.
3. Set `PLANNER_AI_MODEL` in Vercel (production) to a comma-separated list of
   the ones that worked, best first (at most 3 requests are made per draft),
   then redeploy. No code change or release is needed.

If every listed model fails, the planner shows its error and the templates stay
available.
