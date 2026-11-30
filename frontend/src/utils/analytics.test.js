import { trackConversion, updateConsentForAnalytics, trackPageView } from './analytics';
import axiosInstance from './axiosInstance';
import { emitUploadAttempt, emitUploadSuccess } from './uploadEvents';
jest.mock('./axiosInstance', () => ({ post: jest.fn().mockResolvedValue({}) }));
jest.mock('./logger.utils', () => ({ log: jest.fn(), error: jest.fn() }));
const originalNodeEnv = process.env.NODE_ENV;
const originalReactAppNodeEnv = process.env.REACT_APP_NODE_ENV;
beforeEach(() => {
    axiosInstance.post.mockResolvedValue({});
    process.env.NODE_ENV = 'production';
    process.env.REACT_APP_NODE_ENV = 'development';
    window.gtag = jest.fn();
    window.history.replaceState({}, '', '/share/private-secret?email=user@example.com#secret');
    updateConsentForAnalytics({ analytics: false });
    updateConsentForAnalytics({ analytics: true });
    window.gtag.mockClear();
    document.title = 'secret-filename.pdf';
});
afterEach(() => {
    delete window.gtag;
    window.history.replaceState({}, '', '/');
    process.env.NODE_ENV = originalNodeEnv;
    if (originalReactAppNodeEnv === undefined) delete process.env.REACT_APP_NODE_ENV;
    else process.env.REACT_APP_NODE_ENV = originalReactAppNodeEnv;
});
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
    expect(window.gtag.mock.calls.filter(([command]) => command === 'event')).toHaveLength(0);
    updateConsentForAnalytics({ analytics: true });
    expect(trackConversion('secret-file.pdf')).toBe(false);
    delete window.gtag; expect(trackConversion('upload_started')).toBe(false);
    window.gtag = () => { throw new Error('Blocked'); };
    expect(trackConversion('signup_completed')).toBe(false);
});
test('upload lifecycle counts each attempt once and never sends attempt data', () => {
    const payload = { attempt: { _id: 'test-attempt', file: { name: 'private.pdf' }, email: 'user@example.com' } };
    emitUploadAttempt(payload); emitUploadAttempt(payload);
    emitUploadSuccess(payload);
    emitUploadSuccess({ ...payload, conversionRecorded: true });
    emitUploadSuccess({ ...payload, conversionRecorded: true });
    expect(window.gtag.mock.calls.map(call => call[1])).toEqual(['upload_started', 'upload_completed']);
    expect(JSON.stringify(window.gtag.mock.calls)).not.toMatch(/test-attempt|private.pdf|example.com/);
});

test('page views never include private routes, queries, hash or document title', () => {
    window.history.replaceState({}, '', '/share/another-secret?email=user@example.com');
    trackPageView();
    expect(window.gtag).toHaveBeenCalledWith('event', 'page_view', {
        page_location: window.location.origin + '/private', page_referrer: '', page_title: 'OpenBeam',
    });
    expect(JSON.stringify(window.gtag.mock.calls)).not.toMatch(/secret|example.com/);
});

test('campaign tracking requires analytics consent and forwards ad click IDs only with marketing consent', () => {
    updateConsentForAnalytics({ analytics: false });
    window.history.replaceState({}, '', '/pricing?utm_source=google&utm_campaign=summer&gclid=click-123&token=secret');
    axiosInstance.post.mockClear();
    trackPageView();
    expect(axiosInstance.post).not.toHaveBeenCalled();

    updateConsentForAnalytics({ analytics: true, marketing: false });
    expect(axiosInstance.post).toHaveBeenCalledWith('/analytics/attribution', {
        utm_source: 'google', utm_campaign: 'summer',
    }, { timeout: 1500 });
    expect(JSON.stringify(window.gtag.mock.calls)).not.toMatch(/click-123|secret/);

    updateConsentForAnalytics({ analytics: true, marketing: true });
    expect(axiosInstance.post).toHaveBeenLastCalledWith('/analytics/attribution', {
        utm_source: 'google', utm_campaign: 'summer', gclid: 'click-123',
    }, { timeout: 1500 });
    expect(window.gtag).toHaveBeenCalledWith('event', 'page_view', {
        page_location: window.location.origin + '/pricing?utm_source=google&utm_campaign=summer&gclid=click-123',
        page_referrer: '', page_title: 'OpenBeam',
    });
    expect(JSON.stringify(window.gtag.mock.calls)).not.toMatch(/secret/);
});
