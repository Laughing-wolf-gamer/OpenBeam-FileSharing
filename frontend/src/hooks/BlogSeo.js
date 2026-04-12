import { useEffect } from "react";
import { isBrowser } from "../utils/browser";
export const BlogSEO = ({ post }) => {
    useEffect(() => {
        if (!isBrowser) return;
        if (!post) return;
        const { seo } = post;
        const title = (seo && seo.metaTitle) || post.title;
        const description = (seo && seo.metaDescription) || post.excerpt || '';
        const keywords = seo && seo.keywords && seo.keywords.length ? seo.keywords.join(', ') : undefined;
        // Try to build canonical URL from slug if possible
        const url = post.slug ? `${window.location.origin}/blog/${post.slug}` : window.location.href;
        const image = post.coverImage;
        const author = post.author?.name || '';
        const datePublished = post.publishedAt || post.createdAt;

        const prevTitle = document.title;
        document.title = title;

        const upsertName = (name, content) => {
            if (!content) return;
            let tag = document.querySelector(`meta[name="${name}"]`);
            if (!tag) {
                tag = document.createElement('meta');
                tag.setAttribute('name', name);
                document.head.appendChild(tag);
            }
            tag.setAttribute('content', content);
        };
        const upsertProp = (property, content) => {
            if (!content) return;
            let tag = document.querySelector(`meta[property="${property}"]`);
            if (!tag) {
                tag = document.createElement('meta');
                tag.setAttribute('property', property);
                document.head.appendChild(tag);
            }
            tag.setAttribute('content', content);
        };

        upsertName('description', description);
        if (keywords) upsertName('keywords', keywords);

        // Basic Open Graph
        upsertProp('og:title', title);
        upsertProp('og:description', description);
        upsertProp('og:type', 'article');
        upsertProp('og:url', url);
        if (image) upsertProp('og:image', image);

        // Twitter Card
        upsertName('twitter:card', 'summary_large_image');
        upsertName('twitter:title', title);
        upsertName('twitter:description', description);
        if (image) upsertName('twitter:image', image);

        // Canonical link
        let canon = document.querySelector('link[rel="canonical"]');
        if (!canon) {
            canon = document.createElement('link');
            canon.setAttribute('rel', 'canonical');
            document.head.appendChild(canon);
        }
        canon.setAttribute('href', url);

        // JSON-LD structured data for SEO
        let ld = document.getElementById('blog-jsonld');
        if (ld) ld.remove();
        const jsonLd = {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            'headline': title,
            'description': description,
            'image': image ? [image] : undefined,
            'author': author ? { '@type': 'Person', 'name': author } : undefined,
            'datePublished': datePublished,
            'mainEntityOfPage': url,
            'url': url,
        };
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.id = 'blog-jsonld';
        script.innerHTML = JSON.stringify(jsonLd);
        document.head.appendChild(script);

        // Cleanup title and JSON-LD on unmount
        return () => {
            document.title = prevTitle;
            const oldLd = document.getElementById('blog-jsonld');
            if (oldLd) oldLd.remove();
        };
    }, [post]);

    return null;
};