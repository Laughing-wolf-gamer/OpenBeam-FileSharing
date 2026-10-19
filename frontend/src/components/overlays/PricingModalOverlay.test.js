import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { PricingModalOverlayProvider } from './PricingModalOverlay';

jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn() }), { virtual: true });
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: { tokenBalance: 5 } }) }));
jest.mock('./AuthOverlay', () => ({ useAuthOverlay: () => ({ open: jest.fn() }) }));

const requestPurchase = detail => fireEvent(window, new CustomEvent('pricing:open-modal', { detail }));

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
