import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import TokenRechargeModal from './TokenRechargeModal';
import axiosInstance from '../../utils/axiosInstance';

const mockUser = { _id: 'user', tokenBalance: 5, emailVerifiedAt: 'verified' };
const mockDispatch = jest.fn(() => ({ unwrap: () => Promise.resolve() }));
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock('react-redux', () => ({ useDispatch: () => mockDispatch }));
jest.mock('./AuthOverlay', () => ({ useAuthOverlay: () => ({ open: jest.fn() }) }));
jest.mock('../../store-slice/auth-slice', () => ({ getUser: () => ({ type: 'refresh' }) }));
jest.mock('../../utils/axiosInstance', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('../../utils/analytics', () => ({ trackRecharge: jest.fn() }));
jest.mock('../layouts/WorkspaceUpgradeBanner', () => () => null);

const packages = [{ _id: 'small', tokenAmount: 10, value: 9, currency: 'INR' }, { _id: 'large', tokenAmount: 50, value: 35, currency: 'INR' }];
beforeEach(() => {
    sessionStorage.clear();
    axiosInstance.get.mockResolvedValue({ data: { balance: 5, packages } });
    mockDispatch.mockImplementation(() => ({ unwrap: () => Promise.resolve() }));
    window.open = jest.fn(() => ({ document: { body: {} }, location: {}, close: jest.fn() }));
    Object.defineProperty(window, 'crypto', { configurable: true, value: { randomUUID: () => 'test-checkout-identifier' } });
});

test('uses live package prices and recommends the smallest pack covering the shortfall', async () => {
    render(<TokenRechargeModal request={{ requiredTokens: 20, tokenBalance: 5 }} close={jest.fn()} />);
    const recommended = await screen.findByRole('button', { name: /50 tokens/ });
    expect(recommended).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Shortfall: 15/)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Buy Upload Tokens');
});
test('a blocked checkout window never creates a payment order', async () => {
    window.open.mockReturnValue(null);
    render(<TokenRechargeModal request={{}} close={jest.fn()} />);
    await screen.findByRole('button', { name: /10 tokens/ });
    fireEvent.click(screen.getByRole('button', { name: 'Continue to Checkout' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Allow pop-ups');
    expect(axiosInstance.post).not.toHaveBeenCalled();
});
test('pending payment never shows purchase success and double clicks create one checkout', async () => {
    axiosInstance.post.mockImplementation(path => Promise.resolve({ data: path.includes('create-checkout') ? { orderId: 'order', checkoutUrl: 'https://checkout.example.test' } : { applied: false } }));
    render(<TokenRechargeModal request={{}} close={jest.fn()} />);
    await screen.findByRole('button', { name: /10 tokens/ });
    const button = screen.getByRole('button', { name: 'Continue to Checkout' });
    fireEvent.click(button); fireEvent.click(button);
    fireEvent.click(await screen.findByRole('button', { name: 'Check payment status' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('not confirmed');
    expect(screen.queryByText('Tokens added successfully!')).toBeNull();
    expect(axiosInstance.post.mock.calls.filter(([path]) => path.includes('create-checkout'))).toHaveLength(1);
});
test('only backend-confirmed fulfillment refreshes the balance and shows success', async () => {
    sessionStorage.setItem('ob:checkout-pending:user', JSON.stringify({ payload: { orderId: 'order' }, createdAt: Date.now() }));
    axiosInstance.post.mockResolvedValue({ data: { applied: true, receipt: { transactionId: 'order', kind: 'tokens', tokenAmount: 50, value: 35, currency: 'INR' } } });
    render(<TokenRechargeModal request={{}} close={jest.fn()} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Check payment status' }));
    expect(await screen.findByText('Tokens added successfully!')).toBeInTheDocument();
    await waitFor(() => expect(mockDispatch).toHaveBeenCalled());
    expect(sessionStorage.getItem('ob:checkout-pending:user')).toBeNull();
});

test('a closed or canceled checkout can reopen without creating another order', async () => {
    sessionStorage.setItem('ob:checkout-pending:user', JSON.stringify({ payload: { orderId: 'order' }, url: 'https://checkout.example.test/existing', createdAt: Date.now() }));
    render(<TokenRechargeModal request={{}} close={jest.fn()} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reopen checkout' }));
    expect(window.open).toHaveBeenCalledWith('https://checkout.example.test/existing', 'openbeam-checkout', expect.any(String));
    expect(axiosInstance.post).not.toHaveBeenCalled();
});

test('unconfirmed canceled checkout can return to packages and create a fresh order', async () => {
    sessionStorage.setItem('ob:checkout-pending:user', JSON.stringify({ payload: { orderId: 'old-order' }, createdAt: Date.now() }));
    axiosInstance.post.mockImplementation(path => Promise.resolve({ data: path.includes('sync-checkout') ? { applied: false, canRestart: false } : { orderId: 'new-order', checkoutUrl: 'https://checkout.example.test/new' } }));
    render(<TokenRechargeModal request={{}} close={jest.fn()} />);
    await screen.findByRole('button', { name: /10 tokens/ });
    fireEvent.click(screen.getByRole('button', { name: 'Choose package again' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Continue to Checkout' }));
    await screen.findByRole('button', { name: 'Check payment status' });
    expect(JSON.parse(sessionStorage.getItem('ob:checkout-pending:user')).payload.orderId).toBe('new-order');
});

test('late confirmed payment prevents creating a new checkout during retry', async () => {
    sessionStorage.setItem('ob:checkout-pending:user', JSON.stringify({ payload: { orderId: 'paid-order' }, createdAt: Date.now() }));
    axiosInstance.post.mockResolvedValue({ data: { applied: true, receipt: { transactionId: 'paid-order', kind: 'tokens', tokenAmount: 50 } } });
    render(<TokenRechargeModal request={{}} close={jest.fn()} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Choose package again' }));
    expect(await screen.findByText('Tokens added successfully!')).toBeInTheDocument();
    expect(axiosInstance.post.mock.calls.filter(([path]) => path.includes('create-checkout'))).toHaveLength(0);
});
