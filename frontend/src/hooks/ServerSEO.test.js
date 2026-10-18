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
