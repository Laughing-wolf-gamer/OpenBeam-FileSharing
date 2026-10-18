import DOMPurify from 'isomorphic-dompurify';
export const escape = (value = '') => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
export const sanitizePublicHtml = html => DOMPurify.sanitize(html || '', { FORBID_TAGS: ['style', 'form', 'input', 'button', 'iframe'], FORBID_ATTR: ['style'] });

// Attribute order, whitespace, quoting and HTML case must not leave a second
// canonical in the CRA shell. Preserve other link elements, including assets.
export function stripCanonicalLinks(html) {
    return html.replace(/<link\b[^>]*>/gi, tag => {
        const rel = tag.match(/\brel\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
        const tokens = (rel?.[1] || rel?.[2] || rel?.[3] || '').toLowerCase().split(/\s+/);
        return tokens.includes('canonical') ? '' : tag;
    });
}
