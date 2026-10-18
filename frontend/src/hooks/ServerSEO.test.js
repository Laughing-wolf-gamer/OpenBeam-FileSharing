import { prepareCanonicalLinks } from '../utils/canonicalHead';
import { render, waitFor, cleanup } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { ServerSEO } from './ServerSEO';

afterEach(cleanup);

test('client adopts server metadata and safely retains structured data', async () => {
    const value = {
        title: 'Admin title', description: 'Admin description',
        canonical: 'https://openbeam.cloud/upload', image: 'https://openbeam.cloud/og-image.png',
        robots: 'noindex, follow',
        schema: { '@context': 'https://schema.org', '@type': 'WebPage', name: '</script><script>alert(1)</script>' },
    };
    render(<HelmetProvider><ServerSEO value={value} /></HelmetProvider>);
    await waitFor(() => expect(document.title).toBe(value.title));
    expect(document.querySelector('meta[name="robots"]').content).toBe(value.robots);
    expect(document.querySelector('link[rel="canonical"]').href).toBe(value.canonical);
    expect(document.querySelectorAll('meta[name="description"]').length).toBe(1);
    const data = document.querySelector('script[type="application/ld+json"]').textContent;
    expect(JSON.parse(data).name).toBe(value.schema.name);
    expect(data).not.toContain('</script>');
});

test('server and legacy canonicals are handed over and replaced with one link on client navigation', async () => {
    document.head.innerHTML = '<link rel="canonical" href="https://old.test/"><link REL="canonical" href="https://openbeam.cloud/">';
    const bootstrap = document.createElement('script');
    bootstrap.id = 'seo-bootstrap'; bootstrap.type = 'application/json';
    bootstrap.textContent = JSON.stringify({ canonical: 'https://openbeam.cloud/' });
    document.head.appendChild(bootstrap);
    prepareCanonicalLinks();
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(0);
    const value = { title: 'Homepage', description: 'Home', canonical: 'https://openbeam.cloud/', image: '/og-image.png', robots: 'index, follow', schema: { '@type': 'WebPage' } };
    const { rerender } = render(<HelmetProvider><ServerSEO value={value} /></HelmetProvider>);
    await waitFor(() => expect(document.title).toBe('Homepage'));
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    rerender(<HelmetProvider><ServerSEO value={{ ...value, title: 'Tools', canonical: 'https://openbeam.cloud/tools' }} /></HelmetProvider>);
    await waitFor(() => expect(document.head.querySelector('link[rel="canonical"]').href).toBe('https://openbeam.cloud/tools'));
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    bootstrap.remove();
});
