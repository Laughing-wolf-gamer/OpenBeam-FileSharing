// React 19's native head handling does not adopt Helmet's data-rh server
// links when CRA uses createRoot. Remove server/legacy canonicals once before
// mounting; the page SEO component then owns the single client canonical.
// This does not alter the HTML response received by crawlers without JS.
export function prepareCanonicalLinks(doc = document) {
    for (const link of doc.head.querySelectorAll('link')) {
        if (link.rel.toLowerCase().split(/\s+/).includes('canonical')) link.remove();
    }
}
