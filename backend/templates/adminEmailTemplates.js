import DOMPurify from 'isomorphic-dompurify';
import { renderCustomerNewsletter } from './customerNewsletter.js';

export const emailTemplateOptions = [
    { id: 'default', name: 'Default', subject: '', content: '' },
    { id: 'newsletter', name: 'Newsletter', subject: 'The latest from OpenBeam', content: '<p>Hello,</p><p>Here is what is new at OpenBeam. Explore our sharing tools and latest guides below.</p>' },
    { id: 'promotion', name: 'Promotion', subject: '', content: '' },
    { id: 'notification', name: 'Notification', subject: '', content: '' },
    { id: 'alert', name: 'Important alert', subject: '', content: '' },
];

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

export function resolveEmailTemplateId({ templateId, type } = {}) {
    // Older clients may use the email category instead of a dedicated selector.
    const requested = String(templateId ?? (String(type).toLowerCase() === 'newsletter' ? type : 'default')).toLowerCase();
    return emailTemplateOptions.some(option => option.id === requested) ? requested : 'default';
}

export function renderAdminEmail(payload, settings, renderDefault) {
    const templateId = resolveEmailTemplateId(payload);
    const subject = typeof payload.subject === 'string' ? payload.subject : '';
    const content = DOMPurify.sanitize(typeof payload.content === 'string' ? payload.content : '');
    const brandName = settings?.branding?.headerTitle || settings?.siteName || 'OpenBeam';
    const text = DOMPurify.sanitize(content.replace(/<\/(p|div|h[1-6]|li)>|<br\s*\/?>/gi, '\n'), { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
    if (templateId === 'newsletter') {
        const newsletter = renderCustomerNewsletter({
            baseUrl: process.env.CLIENT_URL || settings?.branding?.canonicalUrl || 'https://openbeam.cloud',
            headline: subject || undefined,
            contentHtml: content,
        });
        return { templateId, html: newsletter.html, text: `${subject}\n\n${text}\n\n${newsletter.text}` };
    }
    return {
        templateId,
        html: renderDefault({
            type: templateId === 'default' ? payload.type : templateId,
            subject: escape(subject), content, brandName: escape(brandName),
        }),
        text: `${subject}\n\n${text}`,
    };
}
