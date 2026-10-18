import { Helmet } from 'react-helmet-async';
let initial;
try { initial = JSON.parse(document.getElementById('seo-bootstrap')?.textContent || 'null'); } catch { initial = null; }
export const getServerSEO = () => initial?.path === window.location.pathname ? initial : null;
export function ServerSEO({ value }) {
    return <Helmet>
        <title>{value.title}</title>
        <meta name="description" content={value.description} />
        <meta name="robots" content={value.robots} />
        <link rel="canonical" href={value.canonical} />
        <meta property="og:title" content={value.title} />
        <meta property="og:description" content={value.description} />
        <meta property="og:image" content={value.image} />
        <meta property="og:url" content={value.canonical} />
        <meta property="og:type" content={value.schema['@type'] === 'BlogPosting' ? 'article' : 'website'} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={value.title} />
        <meta name="twitter:description" content={value.description} />
        <meta name="twitter:image" content={value.image} />
        <script type="application/ld+json">{JSON.stringify(value.schema).replace(/</g, '\\u003c')}</script>
    </Helmet>;
}
