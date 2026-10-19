import DOMPurify from 'isomorphic-dompurify';
import { renderCustomerNewsletter } from './customerNewsletter.js';
import { renderMessageEmail } from './messageEmail.js';

export const emailTemplateOptions = [
    { id: 'default', name: 'Default', subject: 'A note from OpenBeam', content: '<p>Hello,</p><p>We have an update to share with you.</p><p>Add your message here before sending.</p>' },
    { id: 'newsletter', name: 'Newsletter', subject: 'The latest from OpenBeam', content: '<p>Hello,</p><p>Here is what is new at OpenBeam. Explore our sharing tools and latest guides below.</p>' },
    { id: 'promotion', name: 'Promotion', subject: 'Explore more possibilities with OpenBeam', content: '<p>Hello,</p><p>Discover the OpenBeam plan that fits your next project.</p><p>Add your offer details, eligibility, and any relevant dates here before sending.</p>' },
    { id: 'notification', name: 'Notification', subject: 'An update from OpenBeam', content: '<p>Hello,</p><p>Add the activity or account update you want to share here.</p><p>Include any relevant details and next steps before sending.</p>' },
    { id: 'alert', name: 'Important alert', subject: 'Important information from OpenBeam', content: '<p>Hello,</p><p>Describe the issue and who it affects here.</p><p>Add any required action, timeframe, and support details before sending.</p>' },
];

export function resolveEmailTemplateId({ templateId, type } = {}) {
    // Older clients may use the email category instead of a dedicated selector.
    const requested = String(templateId ?? (String(type).toLowerCase() === 'newsletter' ? type : 'default')).toLowerCase();
    return emailTemplateOptions.some(option => option.id === requested) ? requested : 'default';
}

export function renderAdminEmail(payload, settings) {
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
    const rendered = renderMessageEmail({
        templateId, subject, contentHtml: content, brandName,
        baseUrl: process.env.CLIENT_URL || settings?.branding?.canonicalUrl || 'https://openbeam.cloud',
    });
    return {
        templateId,
        html: rendered.html,
        text: `${subject}\n\n${text}\n\n${rendered.actionText}`,
    };
}
