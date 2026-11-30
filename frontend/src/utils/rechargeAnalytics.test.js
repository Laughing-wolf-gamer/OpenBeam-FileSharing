import axiosInstance from './axiosInstance';
import { trackRecharge, updateConsentForAnalytics } from './analytics';
jest.mock('./logger.utils', () => ({ log: jest.fn(), error: jest.fn() }));
jest.mock('./axiosInstance', () => ({ post: jest.fn().mockResolvedValue({}) }));
const originalNodeEnv = process.env.NODE_ENV;
const originalReactAppNodeEnv = process.env.REACT_APP_NODE_ENV;
beforeEach(() => {
    axiosInstance.post.mockResolvedValue({});
    process.env.NODE_ENV = 'production';
    process.env.REACT_APP_NODE_ENV = 'development';
    window.gtag = jest.fn();
    localStorage.clear();
    updateConsentForAnalytics({ analytics: true });
    window.gtag.mockClear();
});
afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    if (originalReactAppNodeEnv === undefined) delete process.env.REACT_APP_NODE_ENV;
    else process.env.REACT_APP_NODE_ENV = originalReactAppNodeEnv;
});
test('purchase tracking requires consent and sends only allowed fields', () => {
    updateConsentForAnalytics({ analytics: false });
    trackRecharge('token_checkout_started', { email: 'private@example.test' });
    expect(window.gtag.mock.calls.filter(([command]) => command === 'event')).toHaveLength(0);
    updateConsentForAnalytics({ analytics: true });
    window.gtag.mockClear();
    trackRecharge('token_checkout_started', { package_id: 'pack', token_quantity: 50, email: 'private@example.test', filename: 'private.pdf' });
    expect(window.gtag).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(window.gtag.mock.calls)).not.toMatch(/private/);
});
test('verified transaction emits one custom conversion and one standard purchase', () => {
    const receipt = { transaction_id: 'analytics-test-order', package_id: 'pack', token_quantity: 50, value: 12, currency: 'INR' };
    trackRecharge('token_purchase_completed', receipt, receipt.transaction_id);
    trackRecharge('token_purchase_completed', receipt, receipt.transaction_id);
    expect(window.gtag.mock.calls.map(call => call[1])).toEqual(['token_purchase_completed', 'purchase']);
});
test('missing provider total never produces an invented GA purchase value', () => {
    trackRecharge('token_purchase_completed', { transaction_id: 'no-total', token_quantity: 50 }, 'no-total');
    expect(window.gtag.mock.calls.map(call => call[1])).toEqual(['token_purchase_completed']);
});
