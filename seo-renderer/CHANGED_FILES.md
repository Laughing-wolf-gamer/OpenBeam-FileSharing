# Changed-file report

| File | Change | Purpose |
| --- | --- | --- |
| `.gitignore` | Modified | Track the renderer environment example while keeping local secrets ignored. |
| `backend/controllers/blog.controller.js` | Modified | Enforce published-only public listings, return sitemap metadata, bypass stale public caches, and clear old/new slug entries on edits. |
| `backend/controllers/homePage.controller.js` | Modified | Allow renderer reads to bypass the existing homepage Redis cache. |
| `backend/controllers/legal.controller.js` | Modified | Allow renderer reads to bypass the existing legal/SEO Redis cache. |
| `backend/controllers/settings.controller.js` | Modified | Reuse the settings endpoint with a fresh SEO/branding-only public projection. |
| `backend/lib/blogHtml.js` | Modified | Sanitize and render the full article in the existing backend blog HTML route. |
| `backend/models/blog.model.js` | Modified | Add optional canonical and robots fields to existing blog SEO records. |
| `backend/models/legal.modal.js` | Modified | Add optional robots and image fields to existing page SEO records. |
| `backend/server.js` | Modified | Install content revision tracking, expose no-store revision health, and correct legacy sitemap escaping/dates. |
| `frontend/src/App.js` | Modified | Extend existing private-route noindex coverage. |
| `frontend/src/contexts/DataContext.js` | Modified | Load page SEO settings on relevant public SPA routes. |
| `frontend/src/hooks/BlogSeo.js` | Modified | Adopt initial server metadata and respect blog canonical/robots settings on client navigation. |
| `frontend/src/hooks/SEOManager.js` | Modified | Adopt server metadata, use admin metadata on SPA navigation, normalize canonicals, and remove invented search/date schema fields. |
| `backend/lib/publicHtml.js` | Created | Share HTML escaping and rich-content sanitization using the existing sanitizer dependency. |
| `backend/lib/seoRevision.js` | Created | Invalidate the HTML namespace before content mutation responses finish. |
| `frontend/src/hooks/ServerSEO.js` | Created | Apply the escaped initial public SEO snapshot through Helmet. |
| `frontend/src/hooks/ServerSEO.test.js` | Created | Verify client metadata parity and safe structured data. |
| `seo-renderer/.env.example` | Created | Document renderer configuration and internal secret requirements. |
| `seo-renderer/package.json` | Created | Define dependency-free service startup and Node tests. |
| `seo-renderer/ecosystem.config.cjs` | Created | Provide a reviewable PM2 process definition. |
| `seo-renderer/src/app.js` | Created | Handle public HTML, paginated sitemap, robots, health and authenticated cache purges. |
| `seo-renderer/src/server.js` | Created | Validate environment, bind loopback, log startup and gracefully stop. |
| `seo-renderer/src/render.js` | Created | Render meaningful sanitized page content, metadata, JSON-LD and CRA assets. |
| `seo-renderer/src/content.js` | Created | Map actual public routes and existing fallback copy to admin data. |
| `seo-renderer/src/cache.js` | Created | Bound HTML cache memory, coalesce misses and prevent invalidated fills. |
| `seo-renderer/test/renderer.test.js` | Created | Test rendering, HTTP behavior, publication safety, failure handling and cache semantics. |
| `seo-renderer/test/revision.test.js` | Created | Test mutation invalidation and transfer/read isolation. |
| `seo-renderer/deploy/public-locations.conf` | Created | Provide selective public-route Nginx proxy rules without changing transfer settings. |
| `seo-renderer/deploy/private-robots-map.conf` | Created | Provide private-route X-Robots-Tag mapping with header-inheritance guidance. |
| `seo-renderer/README.md` | Created | Document architecture, constraints, deployment, rollback, tests and remaining live checks. |
| `seo-renderer/CHANGED_FILES.md` | Created | Inventory every created and modified file and its purpose. |
