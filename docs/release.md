# V10 — Vectoria Motion Studio 1.0.1

## Release checklist

- [ ] `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` all pass on a clean checkout.
- [ ] `npm run test:render` passes on a machine with Chromium and FFmpeg (real video files, not mocks).
- [ ] README version, roadmap and limitations match the shipped code.
- [ ] No API keys, secrets, or paid provider calls are required for the default local workflow.
- [ ] Import sanitization, worker origin checks and rate limits reviewed (see Security).
- [ ] License tiers and Admin Dashboard verified locally; pricing decided outside the app.
- [ ] Owner approval obtained before any production deployment.

## Build and deploy

The studio has two parts with different hosting requirements:

1. **Frontend (landing + editor + studios)** is a static Vite build.
   ```bash
   npm ci
   npm run build
   ```
   Deploy `dist/` to Cloudflare Pages (or any static host) with an SPA fallback to `index.html` for `/app/*` routes. On Pages this product family has used `<project>.pages.dev` plus a custom domain.
2. **Video render worker** (`workers/video-renderer`) is a Node service, NOT a Cloudflare Worker and NOT static hosting: it needs a runnable Chromium plus `ffmpeg`/`ffprobe` on PATH (or `FFMPEG_PATH`/`FFPROBE_PATH`). Run it on a VPS or container host, for example:
   ```bash
   npx playwright install --with-deps chromium
   # install ffmpeg/ffprobe via the OS package manager
   npm run preview   # serves the built frontend together with the local render + AI APIs
   ```
   Static hosting alone cannot encode video; without the worker, the editor works fully but video export is unavailable. The optional AI API (`workers/ai-motion`) runs in the same Node process and only activates when the operator sets their own `OPENAI_API_KEY`.

## Security notes

- JSON imports (scene, stock assets, stock metadata) pass through `packages/motion-core/security.ts`: payload size limits, prototype-pollution keys (`__proto__`, `constructor`, `prototype`) rejected at any depth, depth/node/string caps, then the existing schema validators remain the authority.
- Both worker APIs only accept loopback hosts/origins, cap request bodies (render 2 MB, AI 20 KB), send `nosniff`/`DENY` framing/CSP `default-src 'none'` headers, and the render API rate-limits POSTs (60/minute, local single-user assumption).
- The local administration API uses an expiring HttpOnly session cookie and a rate-limited password check. Cloud authentication and multi-tenant job isolation are outside the local release.

## Licensing notes

Set `VECTORIA_ADMIN_PASSWORD` to a unique password of at least 16 characters in the server process environment. Open `/admin` to sign in, issue or revoke licenses. Activate the one-time code in Settings. Each normalized owner ID can have one active entitlement, and each code binds once to a browser cookie. Clearing cookies requires revocation and reissue by the operator. Back up the registry configured by `VECTORIA_LICENSE_FILE` (default `.vectoria/licenses.json`). The registry stores token hashes with owner IDs. Legacy checksummed codes have no effect on server entitlements.

Set `VECTORIA_REQUIRE_LICENSE=1` to enable local server enforcement. Free permits single exports up to 1280×720, Personal permits Full HD and batch, and Pro permits all supported dimensions. Default local studio mode permits rendering without a code. This deployment assumes one trusted workstation and worker process. For online sales, use an operator-controlled service, authenticated accounts, tenant isolation, HTTPS, and a persistent transactional registry.

## Known limitations (honest list)

- No automatic submission to Adobe Stock or any marketplace; Stock Studio prepares metadata, QC and tracking only.
- Render queue and rendered files are temporary (worker memory/disk retention); restarting the worker loses queued jobs.
- No browser-only video encoding, transparent video, or PNG-sequence ZIP export.
- Projects and stock catalog use browser localStorage. Activated browser credentials use an HttpOnly cookie and the license registry lives on the local server.
- Loop seamlessness and batch similarity are raster heuristics, not perceptual guarantees.
- Group layers are selection/bulk-action groups, not nested transforms; keyframes do not guarantee a seamless loop when the end frame differs.
