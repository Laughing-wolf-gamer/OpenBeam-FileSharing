import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { PricingModalOverlayProvider } from './PricingModalOverlay';
import axiosInstance from '../../utils/axiosInstance';

jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn() }), { virtual: true });
let mockUser;
beforeEach(() => { mockUser = { tokenBalance: 5, emailVerifiedAt: '2026-10-19' }; axiosInstance.get.mockImplementation(() => new Promise(() => {})); });
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock('./AuthOverlay', () => ({ useAuthOverlay: () => ({ open: jest.fn() }) }));
jest.mock('../layouts/TokenConversionPrompts', () => () => null);
jest.mock('react-redux', () => ({ useDispatch: () => jest.fn() }));
jest.mock('../../utils/axiosInstance', () => ({ get: jest.fn(() => new Promise(() => {})), post: jest.fn() }));

const requestPurchase = detail => fireEvent(window, new CustomEvent('pricing:open-modal', { detail }));

test('recommends email verification for an unverified user with no tokens', () => {
    mockUser = { tokenBalance: 0, emailVerifiedAt: null };
    const recommend = jest.fn();
    window.addEventListener('email-verification:recommend', recommend);
    render(<PricingModalOverlayProvider />);
    requestPurchase({ requiredTokens: 1, tokenBalance: 0 });
    expect(recommend).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Tokens Required')).not.toBeInTheDocument();
    window.removeEventListener('email-verification:recommend', recommend);
});

test('loading the website and waiting does not open a purchase prompt', () => {
    jest.useFakeTimers();
    render(<PricingModalOverlayProvider><p>Website content</p></PricingModalOverlayProvider>);
    act(() => jest.advanceTimersByTime(240000));
    expect(screen.queryByText('Tokens Required')).not.toBeInTheDocument();
    jest.useRealTimers();
});

test.each([
    {},
    { requiredTokens: 5, tokenBalance: 5 },
    { requiredTokens: 5, tokenBalance: 10 },
    { requiredTokens: 0, tokenBalance: 0 },
    { requiredTokens: null, tokenBalance: 0 },
    { requiredTokens: '', tokenBalance: 0 },
    { requiredTokens: 10, tokenBalance: 'invalid' },
    { requiredTokens: Infinity, tokenBalance: 0 },
])('does not interrupt users without a confirmed token shortfall: %j', payload => {
    render(<PricingModalOverlayProvider />);
    requestPurchase(payload);
    expect(screen.queryByText('Tokens Required')).not.toBeInTheDocument();
});

test.each([
    { requiredTokens: 6, tokenBalance: 5 },
    { requiredTokens: '6', tokenBalance: '5' },
    { requiredTokens: 1, tokenBalance: 0 },
    { requiredTokens: 6 },
])('an attempted action with insufficient tokens opens the purchase prompt: %j', payload => {
    render(<PricingModalOverlayProvider />);
    requestPurchase(payload);
    expect(screen.getByText('Tokens Required')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByText('Tokens Required')).not.toBeInTheDocument();
});
