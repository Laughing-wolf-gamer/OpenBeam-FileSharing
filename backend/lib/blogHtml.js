import { stripCanonicalLinks } from './publicHtml.js';
import DOMPurify from 'isomorphic-dompurify';
const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

export function renderBlogHtml(template, { baseUrl, post, posts = [], seo = {}, notFound = false }) {
    const base = new URL(baseUrl).origin;
    const url = `${base}/blog${post ? `/${encodeURIComponent(post.slug)}` : ''}`;
    const title = notFound ? 'Article not found | OpenBeam' : post
        ? post.seo?.metaTitle || post.title : seo.title || 'Openbeam-Knowledge Center';
    const description = post ? post.seo?.metaDescription || post.excerpt || ''
        : seo.description || 'Explore expert guides, cybersecurity insights, performance optimization tips, and product release updates. Learn how to securely share files online with end-to-end encryption and ephemeral delivery.';
    const keywords = post ? post.seo?.keywords : seo.keywords;
    const imageUrl = new URL(post?.coverImage || '/og-image.png', base).href;
    const meta = (key, value, property = false) => `<meta data-rh="true" ${property ? 'property' : 'name'}="${key}" content="${escapeHtml(value)}" />`;
    const structuredData = post ? {
        '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title,
        description, image: [imageUrl], url, mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        author: post.author?.name ? { '@type': 'Person', name: post.author.name } : undefined,
        datePublished: post.publishedAt || post.createdAt, dateModified: post.updatedAt,
    } : { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url };
    const head = [
        `<title>${escapeHtml(title)}</title>`, meta('description', description),
        keywords?.length ? meta('keywords', Array.isArray(keywords) ? keywords.join(', ') : keywords) : '',
        `<link data-rh="true" rel="canonical" href="${escapeHtml(url)}" />`,
        meta('og:title', title, true), meta('og:description', description, true),
        meta('og:type', post ? 'article' : 'website', true), meta('og:url', url, true),
        meta('og:image', imageUrl, true), meta('twitter:card', 'summary_large_image'),
        meta('twitter:title', title), meta('twitter:description', description),
        meta('twitter:image', imageUrl), meta('twitter:url', url),
        notFound ? meta('robots', 'noindex') : '',
        `<script data-rh="true" type="application/ld+json">${JSON.stringify(structuredData).replace(/</g, '\\u003c')}</script>`,
    ].join('\n');
    // Replace the homepage tags rather than creating conflicting metadata. Helmet
    // owns the injected tags so client navigation can replace them cleanly.
    const html = template.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i, original => stripCanonicalLinks(original)
        .replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, '')
        .replace(/<meta\b[^>]*(?:name|property)\s*=\s*["'](?:description|keywords|robots|og:[^"']+|twitter:[^"']+)["'][^>]*>/gi, '')
        .replace(/<link\b[^>]*rel\s*=\s*["']canonical["'][^>]*>/gi, '')
        .replace(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<\/head>/i, `${head}</head>`));
    const content = post
        ? `<article><h1>${escapeHtml(post.title)}</h1><p>${escapeHtml(post.excerpt)}</p>${DOMPurify.sanitize(post.content || '', { FORBID_TAGS: ['style', 'form', 'iframe'], FORBID_ATTR: ['style'] })}</article>`
        : `<main><h1>${escapeHtml(title)}</h1>${posts.map(item => `<article><h2><a href="${base}/blog/${encodeURIComponent(item.slug)}">${escapeHtml(item.title)}</a></h2><p>${escapeHtml(item.excerpt)}</p></article>`).join('')}</main>`;
    return html.replace(/<div id="root"><\/div>/, `<div id="root">${content}</div>`);
}
