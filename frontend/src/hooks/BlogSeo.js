import { useEffect } from "react";
import { isBrowser } from "../utils/browser";

export const BlogSEO = ({ post }) => {
    useEffect(() => {
		if(!isBrowser) return;
        if (!post) return;
        const { seo} = post;
		if(!seo) return;
        const title = seo.metaTitle || post.title;
        const description = seo.metaDescription || post.excerpt || '';
        const keywords = (seo.keywords && seo.keywords.length) ? seo.keywords.join(', ') : undefined;
        const url = window.location.href;
        const image = post.coverImage;
	
        // Set document title
        const prevTitle = document.title;
        document.title = title;

        // Utility to upsert meta tag (by name)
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
        // Utility to upsert meta tag (by property for OG / Twitter)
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

        // Cleanup title on unmount (optional)
        return () => {
            document.title = prevTitle;
        };
    }, [post]);

    return null;
};