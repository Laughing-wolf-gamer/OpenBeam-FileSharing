# Dynamic public HTML for OpenBeam

## Architecture assessment and decision

The repository contains a CRA 5 frontend (React 19, Router 7), Express 5 backend,
MongoDB models, Redis response caches, Helmet, and browser-dependent upload/tool
components. Routes are in `frontend/src/App.js`. SEOManager/BlogSEO manage client
metadata. Admin writes already target Settings.seo, LegalSettings.seo (including
the legacy `cannonical` spelling), and Blog.seo. Homepage content is separately
admin-managed. Existing public APIs provide all required content. No database,
SEO admin panel or duplicate content endpoint was added.

The previous `/blog` backend HTML route rendered excerpts instead of full bodies.
Other routes had no initial visible content. The existing sitemap fabricated
lastmod dates. Full SSR would require changes to browser-only providers, file
APIs, lazy components and the CRA bootstrap. Dedicated templates (Option B) are
the smaller integration: public responses contain visible content inside the
existing build shell, with exactly its hashed assets. CRA uses createRoot and
replaces this content normally; this is deliberately not React hydration.
Everyone receives the same HTML, independent of user agent or cookies.

Supported routes: `/`, `/upload`, `/folder-upload`, `/tools`, `/blog`,
`/blog/:slug`, `/about`, `/faq`, `/contact`, `/terms-of-service`, `/privacy-policy`.
There is no `/tools/:slug` route in CRA. Pricing remains CRA because its billing
UI is outside this change. Tools/uploads/forms retain their existing interactive
CRA implementations and require JavaScript. Without JavaScript visitors can
read public content and follow ordinary navigation links. Templates summarize
existing tools/upload copy; MongoDB content is never replaced with hardcoded copy.

The renderer fetches only public APIs and sends no visitor credentials upstream.
The settings API's `renderer=1` mode selects only SEO and branding, never SMTP,
auth configuration or other private settings. Legal/home renderer reads bypass
older Redis caches. Public blog endpoints always query current published state;
client/proxy response caching is disabled to avoid stale unpublished content.
Rich article/legal content is sanitized again on output. JSON script content and
attributes are escaped. Missing/draft articles return 404; dependency failures
return uncached 503 and noindex. A failed backend never turns into a fake 404.

## Cache contract and compatibility risks

HTML uses a bounded in-memory TTL cache with coalesced concurrent misses. Each
request checks `seoRevision` on the existing backend `/api/health-check` before
reading HTML. Content/settings mutation responses change the revision before
acknowledgement, even when a write is followed by an error. Revision changes
clear cached HTML, sitemap and pending cache fills. Unpublishing, deleting and
renaming invalidate the entire namespace, so old slugs become real 404s. There
is no slug history in the model; old-slug redirects cannot be inferred safely.
HTTP responses use no-store so an outer cache cannot outlive publication state.

**Run the existing backend as one process/fork instance for this implementation.**
Its revision is process-local and resets on restart. Multiple renderer instances
are safe against the same single backend. If production uses multiple backend
workers/hosts, move revision/gating to the existing shared Redis before enabling
routing; do not use this process-local contract behind a backend load balancer.
Out-of-band MongoDB writes do not bump revision: use the authenticated invalidation
endpoint afterwards (or restart the renderer). New pages default to index/follow;
optional Blog.seo canonical/robots and LegalSettings SEO robots/image fields are
backward compatible. The current admin forms continue to work without changes;
new optional fields are available through existing admin APIs.

Client metadata adopts the response's public SEO snapshot for the initial route,
preventing asynchronous global settings from overwriting server metadata. Normal
client navigation uses the existing Helmet components. Reload after admin edits
to see a new response. No route guard, payment handler or transfer implementation
is changed. Initial noninteractive layouts are intentionally simpler than CRA.

## Deployment (review before applying)

Requirements: Node 22+, existing backend dependencies (including DOMPurify),
existing MongoDB/Redis, existing CRA build and existing PM2/Nginx installation.
The service uses Node's HTTP server and built-in fetch, with no additional package
installation or Chromium. Shared sanitization resolves from backend dependencies.

From the repository root on the VPS:

```sh
cd backend && npm ci
cd ../frontend && npm ci && npm run build
cd ../seo-renderer
cp .env.example .env
# Edit .env: API_URL must match the ACTUAL existing backend port.
# Set INVALIDATION_SECRET to at least 32 random characters.
# Keep HOST=127.0.0.1. FRONTEND_BUILD_DIR resolves from seo-renderer/.
# For a backend on another host, API_URL MUST use HTTPS.
npm test
# Restart the existing backend using its existing process name/config.
# Verify /api/health-check includes seoRevision before starting the renderer.
pm2 start ecosystem.config.cjs
curl -f http://127.0.0.1:3100/health
curl -f http://127.0.0.1:3100/ | head
pm2 save
```

Do not change the backend's deployment topology silently. Verify its PM2 instance
count first. Keep its current port, transfer timeouts, workers and environment.
No existing Nginx or PM2 config was present in the repository. The included files
are additive review snippets, not replacements for production server blocks.

1. Back up the current Nginx configuration and record frontend/backend revisions.
2. Include `deploy/private-robots-map.conf` in `http {}`. Add its X-Robots-Tag
   directive to the frontend server alongside all existing security headers,
   preserving Nginx header inheritance as explained in that file.
3. Include `deploy/public-locations.conf` in the existing frontend TLS server.
   Check regex precedence and remove superseded blog/sitemap locations. Existing
   `^~` locations can override regex matches; validate the actual server config.
4. Retain all SSL certificates, domain redirects, static asset caches, rate
   limits, API/transfer proxies, client_max_body_size, buffering and timeout values.
   Retain `location / { try_files $uri $uri/ /index.html; }` or its existing equivalent.
5. Never proxy `/internal/` or `/health` to the renderer; firewall port 3100.
6. Validate first, then reload only after operational approval:

```sh
sudo nginx -t
sudo systemctl reload nginx
```

No production files are overwritten and no deployment is performed by this change.

## Operations and invalidation

Admin changes automatically change the revision; no webhook setup is necessary.
For an out-of-band content change or manual purge, from the VPS:

```sh
curl -f -X POST http://127.0.0.1:3100/internal/cache/invalidate \
  -H "Authorization: Bearer $INVALIDATION_SECRET"
```

Keep this endpoint internal. For operations across hosts, use an authenticated
HTTPS tunnel/internal network rather than opening the service publicly. Configure
TTL, entry bound and API timeout through `.env`. `/health` checks service liveness;
monitor a public HTML request separately for backend/build readiness. JSON error
logs go to stderr and PM2 logs; use the site's existing log rotation or configure
PM2 rotation. Graceful SIGINT/SIGTERM shutdown drains connections with a 10s bound.
Restart the renderer after replacing the CRA build to discard cached old asset URLs.

## Verification and production checks

```sh
node --test seo-renderer/test/*.test.js backend/lib/blogHtml.test.js backend/routes/blog.page.route.test.js
cd frontend && npm run build
curl -Ls https://openbeam.cloud/
curl -Ls https://openbeam.cloud/folder-upload
curl -I https://openbeam.cloud/sitemap.xml
curl -i https://openbeam.cloud/blog/KNOWN-PUBLISHED-SLUG
curl -i https://openbeam.cloud/blog/nonexistent-slug
```

Automated tests use actual loopback HTTP responses with fixture public APIs; they
check initial content, metadata, XSS, full articles, 404s, invalidation, cache bounds
and concurrency, backend failure, sitemap exclusions and canonical redirects.
They do not contact production MongoDB or exercise large transfers.

On staging after deployment: disable JavaScript and read a published article and
home/folder pages; enable it and verify tools/forms and ordinary SPA navigation;
check static JS/CSS fetches, authenticated guards, uploads and downloads (including
folder transfers); update SEO in admin and confirm the very next HTTP response;
unpublish/delete/rename an article and verify its old path returns 404 immediately.
Verify private/share/download URLs return the configured X-Robots-Tag and retain
all existing access checks. Inspect sitemap for canonical/noindex eligibility.
Use Google's Rich Results Test and Schema.org validator on the deployed article,
then Search Console URL Inspection. JSON-LD is locally parsed by tests; external
validators and production indexing were not run here. Rich results/rankings and
index refresh timing are not guaranteed.

## Rollback

Restore the backed-up Nginx configuration, run `sudo nginx -t`, then reload Nginx.
This returns public requests to the previous CRA/static routing. Stop the renderer
with `pm2 stop openbeam-seo`. Restore the prior frontend build and backend code
revisions using the existing release procedure and restart the existing backend.
Optional schema fields require no destructive data migration or database rollback.
Keep the backend publication-visibility fixes if rolling back only renderer routing.

## Local verification results

- 12 Node renderer/legacy blog tests passed.
- 1 targeted CRA ServerSEO test passed (metadata, robots, canonical, JSON escaping).
- CRA production build passed with existing lint/Browserslist warnings.
- Existing `src/App.test.js` could not run: CRA/Jest cannot resolve
  `react-router-dom` from App.js. It is the unchanged CRA starter test expecting a
  ?learn react? link; this unrelated suite remains a known verification limitation.
- Syntax checks, schema-path compatibility and `git diff --check` passed.
- Production Nginx validation, browser transfer checks and external schema/search
  validation remain deployment steps; no live service was changed.
