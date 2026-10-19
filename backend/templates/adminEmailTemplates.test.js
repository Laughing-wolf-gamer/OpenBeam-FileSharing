import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emailTemplateOptions, renderAdminEmail, resolveEmailTemplateId } from './adminEmailTemplates.js';

const settings = { branding: { headerTitle: 'OpenBeam', canonicalUrl: 'https://openbeam.cloud' } };
const payload = { subject: 'An update', content: '<p>Your latest news</p>', type: 'promotional' };

test('no selection and unknown selections use the default design', () => {
    assert.equal(resolveEmailTemplateId(payload), 'default');
    const rendered = renderAdminEmail({ ...payload, templateId: 'not-a-template' }, settings);
    assert.equal(rendered.templateId, 'default');
    assert.match(rendered.html, /Your latest news/);
});

test('Newsletter selection renders the newsletter shell and composed message once', () => {
    for (const selector of [{ templateId: 'newsletter' }, { type: 'NewsLetter' }]) {
        const rendered = renderAdminEmail({ ...payload, ...selector }, settings);
        assert.equal(rendered.templateId, 'newsletter');
        assert.match(rendered.html, /LESS FRICTION/);
        assert.match(rendered.html, /An update/);
        assert.equal(rendered.html.split('Your latest news').length - 1, 1);
        assert.equal((rendered.html.match(/<!DOCTYPE html>/g) || []).length, 1);
        assert.match(rendered.text, /Your latest news/);
    }
});

test('explicit default overrides the legacy newsletter category', () => {
    assert.equal(resolveEmailTemplateId({ templateId: 'default', type: 'newsletter' }), 'default');
});

test('all advertised designs can render and retain the composed content', () => {
    for (const option of emailTemplateOptions) {
        const rendered = renderAdminEmail({ ...payload, templateId: option.id }, settings);
        assert.equal(rendered.templateId, option.id);
        assert.match(rendered.html, /Your latest news/);
    }
});

test('content is sanitized, subject is escaped and normal links are retained', () => {
    for (const { id: templateId } of emailTemplateOptions) {
        const rendered = renderAdminEmail({ ...payload, templateId, subject: '<img src=x onerror=alert(1)>', content: '<script>alert(1)</script><p onclick="alert(1)">Hello <a href="https://openbeam.cloud/blog">Guides</a></p>' }, settings);
        assert.doesNotMatch(rendered.html, /<script>|onclick=/);
        assert.match(rendered.html, /&lt;img/);
        assert.match(rendered.html, /href="https:\/\/openbeam.cloud\/blog"/);
    }
});

test('each message design has its own visual identity and action in both email versions', () => {
    const expected = {
        default: ['A NOTE FROM YOUR TEAM', '#4f46e5', '/upload'],
        promotion: ['DISCOVER MORE', '#6d28d9', '/pricing'],
        notification: ['KEEPING YOU IN THE LOOP', '#0f766e', '/dashboard'],
        alert: ['IMPORTANT NOTICE', '#92400e', '/contact'],
    };
    for (const [templateId, [label, color, route]] of Object.entries(expected)) {
        const rendered = renderAdminEmail({ ...payload, templateId }, settings);
        assert.ok(rendered.html.includes(label));
        assert.ok(rendered.html.includes(color));
        assert.ok(rendered.html.includes(`https://openbeam.cloud${route}`));
        assert.ok(rendered.text.includes(`https://openbeam.cloud${route}`));
        assert.equal(rendered.html.split('Your latest news').length - 1, 1);
        assert.equal((rendered.html.match(/<!DOCTYPE html>/g) || []).length, 1);
        assert.match(rendered.html, /@media only screen/);
    }
});

test('Default keeps its own design regardless of the email category', () => {
    const rendered = renderAdminEmail({ ...payload, type: 'promotional' }, settings);
    assert.match(rendered.html, /A NOTE FROM YOUR TEAM/);
    assert.doesNotMatch(rendered.html, /DISCOVER MORE/);
});
