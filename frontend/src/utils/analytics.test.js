import { trackConversion, updateConsentForAnalytics, trackPageView } from './analytics';
import { emitUploadAttempt, emitUploadSuccess } from './uploadEvents';
jest.mock('./axiosInstance', () => ({ post: jest.fn().mockResolvedValue({}) }));
jest.mock('./logger.utils', () => ({ log: jest.fn(), error: jest.fn() }));
beforeEach(() => {
    process.env.REACT_APP_NODE_ENV = 'production';
    window.gtag = jest.fn();
    updateConsentForAnalytics({ analytics: true });
    window.history.replaceState({}, '', '/share/private-secret?email=user@example.com#secret');
    document.title = 'secret-filename.pdf';
});
afterEach(() => { delete window.gtag; window.history.replaceState({}, '', '/'); });
test('conversion payload has only fixed safe fields despite private URL and malicious extras', () => {
    expect(trackConversion('share_link_created', { filename: 'secret.pdf', url: '/private-link', email: 'user@example.com' })).toBe(true);
    expect(window.gtag).toHaveBeenCalledWith('event', 'share_link_created', {
        page_location: window.location.origin + '/', page_referrer: '', page_title: 'OpenBeam',
    });
    expect(JSON.stringify(window.gtag.mock.calls)).not.toMatch(/secret|example.com|filename|private-link/);
});
test('consent denial, missing tag, invalid event and tag errors fail safely', () => {
    updateConsentForAnalytics({ analytics: false });
    expect(trackConversion('upload_started')).toBe(false);
    expect(window.gtag).not.toHaveBeenCalled();
    updateConsentForAnalytics({ analytics: true });
    expect(trackConversion('secret-file.pdf')).toBe(false);
    delete window.gtag; expect(trackConversion('upload_started')).toBe(false);
    window.gtag = () => { throw new Error('Blocked'); };
    expect(trackConversion('signup_completed')).toBe(false);
});
test('upload lifecycle counts each attempt once and never sends attempt data', () => {
    const payload = { attempt: { _id: 'test-attempt', file: { name: 'private.pdf' }, email: 'user@example.com' } };
    emitUploadAttempt(payload); emitUploadAttempt(payload);
    emitUploadSuccess(payload); emitUploadSuccess(payload);
    expect(window.gtag.mock.calls.map(call => call[1])).toEqual(['upload_started', 'upload_completed']);
    expect(JSON.stringify(window.gtag.mock.calls)).not.toMatch(/test-attempt|private.pdf|example.com/);
});

test('page views never include private routes, queries, hash or document title', () => {
    trackPageView({ path: '/share/private-secret', fullPath: '?email=user@example.com' });
    expect(window.gtag).toHaveBeenCalledWith('event', 'page_view', {
        page_location: window.location.origin + '/private', page_referrer: '', page_title: 'OpenBeam',
    });
    expect(JSON.stringify(window.gtag.mock.calls)).not.toMatch(/secret|example.com/);
});
