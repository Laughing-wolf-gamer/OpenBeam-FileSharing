import { createRequire } from 'node:module';
const sharingGuide = createRequire(import.meta.url)('../../frontend/src/content/homeSharingGuide.json');
import { escape, sanitizePublicHtml as rich, stripCanonicalLinks } from '../../backend/lib/publicHtml.js';
export { escape };
import { pages } from './content.js';
export const json = value => JSON.stringify(value).replace(/</g, '\\u003c');
export function safeUrl(value, base, fallback) {
    try { const url = new URL(value || fallback, base); return ['http:', 'https:'].includes(url.protocol) ? url.href : new URL(fallback, base).href; }
    catch { return new URL(fallback, base).href; }
}
export function metadata(path, { settings = {}, legal = {}, post } = {}, base) {
    const page = pages[path] || {};
    const global = settings.seo || {};
    const overrides = Object.fromEntries(Object.entries(legal.seo?.[page.key] || {}).filter(([, value]) => value !== '' && value != null));
    const local = post?.seo || { ...(legal[page.meta] || {}), ...overrides };
    const title = post ? local.metaTitle || post.title : local.title || (path === '/' ? global.metaTitle || global.siteTitle : '') || page.title;
    const description = post ? local.metaDescription || post.excerpt : local.description || (path === '/' ? global.metaDescription || global.siteDescription : '') || page.description || title;
    const target = new URL(safeUrl(local.canonical || local.cannonical, base, path));
    target.search = ''; target.hash = '';
    target.pathname = target.pathname.replace(/\/+$/, '') || '/';
    const canonical = target.href;
    return { title, description, canonical, image: safeUrl(post?.coverImage || local.image || global.metaImage, base, '/og-image.png'), robots: local.robots || 'index, follow' };
}
export function render(template, path, data, base, notFound = false) {
    const { settings = {}, legal = {}, home = {}, posts = [], post } = data;
    const page = pages[path] || {};
    const meta = notFound ? { title: 'Page not found | OpenBeam', description: 'The requested page could not be found.', canonical: new URL(path, base).href, image: new URL('/og-image.png', base).href, robots: 'noindex' } : metadata(path, data, base);
    const tag = (name, value, property = false) => `<meta data-rh="true" ${property ? 'property' : 'name'}="${name}" content="${escape(value)}">`;
    const schema = post && !notFound ? { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: meta.description, url: meta.canonical, mainEntityOfPage: meta.canonical, image: meta.image, ...(post.author?.name ? { author: { '@type': 'Person', name: post.author.name } } : {}), ...(post.publishedAt ? { datePublished: post.publishedAt } : {}), ...(post.updatedAt ? { dateModified: post.updatedAt } : {}) } : { '@context': 'https://schema.org', '@type': path === '/blog' ? 'CollectionPage' : 'WebPage', name: meta.title, description: meta.description, url: meta.canonical };
    let content = `<h1>${escape(page.heading || meta.title)}</h1><p>${escape(page.text || meta.description)}</p>`;
    if (path === '/') content = `<h1>${escape(home.HeroContent?.title || meta.title)}</h1><p>${escape(home.HeroContent?.subtitle)}</p><p>${escape(home.HeroContent?.description || meta.description)}</p>` + ['whyChooseUs', 'howItWorks'].map(key => (home[key] || []).filter(x => x.enable !== false).map(x => `<section><h2>${escape(x.title)}</h2><p>${escape(x.description)}</p></section>`).join('')).join('');
    if (path === '/') content += `<section aria-labelledby="sharing-guide-title"><h2 id="sharing-guide-title">${escape(sharingGuide.title)}</h2>${sharingGuide.sections.map(section => `<section><h3>${escape(section.title)}</h3><p>${escape(section.description)}</p></section>`).join('')}</section>`;
    if (path === '/blog') content += posts.map(p => `<article><h2><a href="/blog/${encodeURIComponent(p.slug)}">${escape(p.title)}</a></h2><p>${escape(p.excerpt)}</p></article>`).join('');
    if (post) content = `<article><h1>${escape(post.title)}</h1>${post.author?.name ? `<p>By ${escape(post.author.name)}</p>` : ''}${post.publishedAt ? `<p><time datetime="${escape(post.publishedAt)}">${escape(post.publishedAt)}</time></p>` : ''}${rich(post.content)}</article>`;
    if (page.sections) content += (legal[page.sections] || []).filter(x => x.visible !== false).map(x => `<section><h2>${escape(x.title)}</h2>${rich(x.content)}${(x.subsections || []).filter(s => s.visible !== false).map(s => `<h3>${escape(s.title)}</h3>${rich(s.content)}`).join('')}</section>`).join('');
    if (path === '/faq') content += (legal.faqs || []).filter(x => x.visible !== false).map(x => `<section><h2>${escape(x.question)}</h2>${rich(x.answer)}</section>`).join('');
    if (path === '/contact') content += (legal.contactFormMeta?.contactInfo || []).filter(x => x.visible !== false).map(x => `<p>${escape(x.label)}: ${escape(x.value)}</p>`).join('');
    if (notFound) content = '<h1>Page not found</h1><p>The requested page could not be found.</p>';
    const head = `<title>${escape(meta.title)}</title>${tag('description', meta.description)}${tag('robots', meta.robots)}<link data-rh="true" rel="canonical" href="${escape(meta.canonical)}">` + ['title', 'description', 'image'].map(k => tag(`og:${k}`, meta[k], true) + tag(`twitter:${k}`, meta[k])).join('') + tag('og:url', meta.canonical, true) + tag('og:type', post ? 'article' : 'website', true) + tag('twitter:card', 'summary_large_image') + `<script data-rh="true" type="application/ld+json">${json(schema)}</script><script id="seo-bootstrap" type="application/json">${json({ path, ...meta, schema })}</script>`;
    return template.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i, original => stripCanonicalLinks(original).replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, '').replace(/<meta\b[^>]*(?:name|property)=["'](?:description|keywords|robots|og:[^"']+|twitter:[^"']+)["'][^>]*>/gi, '').replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi, '').replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, '').replace('</head>', head + '</head>')).replace(/<div id="root"><\/div>/, `<div id="root"><div class="mx-auto max-w-5xl p-6"><nav aria-label="Main">${Object.keys(pages).map(p => `<a class="mr-4 underline" href="${p}">${escape(p === '/' ? 'Home' : pages[p].heading || pages[p].title)}</a>`).join('')}</nav><main>${content}<p>Interactive uploads, tools and forms require JavaScript.</p></main></div></div>`);
}
