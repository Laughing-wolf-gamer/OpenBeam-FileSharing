import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import EmailVerificationNotice from './EmailVerificationNotice';
import axiosInstance from '../../utils/axiosInstance';

const mockDispatch = jest.fn();
let mockUser;
jest.mock('react-redux', () => ({ useDispatch: () => mockDispatch }));
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user:mockUser }) }));
jest.mock('../../store-slice/auth-slice', () => ({ getUser: () => ({ type:'refresh-user' }) }));
jest.mock('../../utils/axiosInstance', () => ({ post:jest.fn() }));

beforeEach(() => { jest.clearAllMocks(); mockUser = { email:'test@example.com' }; });
test('does not prompt anonymous or verified users', () => {
    mockUser = null;
    const { rerender } = render(<EmailVerificationNotice />);
    expect(screen.queryByRole('textbox')).toBeNull();
    mockUser = { emailVerifiedAt:'2026-10-19' };
    rerender(<EmailVerificationNotice />);
    expect(screen.queryByRole('textbox')).toBeNull();
});

test('a blocked upload expands verification and recommends the free tokens', () => {
    render(<EmailVerificationNotice />);
    fireEvent(window, new CustomEvent('email-verification:recommend'));
    expect(screen.getByRole('status')).toHaveTextContent('Verify your email to get 500 free tokens');
    expect(screen.getByRole('textbox')).toBeInTheDocument();
});

test('the floating banner minimizes to a visible reward button and reopens without reloading', () => {
    const { container } = render(<EmailVerificationNotice />);
    expect(container).toBeEmptyDOMElement();
    expect(screen.getByRole('region', { name: 'Email verification' })).toHaveClass('fixed');
    fireEvent.click(screen.getByRole('button', { name: 'Minimize email verification' }));
    expect(screen.queryByRole('region', { name: 'Email verification' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Verify email to get 500 free tokens' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'saved-code' } });
    fireEvent.click(screen.getByRole('button', { name: 'Minimize email verification' }));
    fireEvent.click(screen.getByRole('button', { name: 'Verify email to get 500 free tokens' }));
    expect(screen.getByRole('textbox')).toHaveValue('saved-code');
    expect(screen.getByRole('textbox')).toHaveFocus();
});

test('a blocked upload restores a minimized verification panel', () => {
    render(<EmailVerificationNotice />);
    fireEvent.click(screen.getByRole('button', { name: 'Minimize email verification' }));
    fireEvent(window, new CustomEvent('email-verification:recommend'));
    expect(screen.getByRole('textbox')).toBeInTheDocument();
});
test('submits code and refreshes the balance after verification', async () => {
    axiosInstance.post.mockResolvedValue({ data:{ message:'Verified' } });
    render(<EmailVerificationNotice />);
    expect(screen.getByText('Verify your email to claim your free tokens')).toBeInTheDocument();
    expect(screen.getByText(/We sent a verification code to/)).toHaveTextContent('test@example.com');
    expect(screen.getByText(/receive 500 free tokens/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name:'Verify email' }));
    fireEvent.change(screen.getByRole('textbox'), { target:{ value:'abc123' } });
    fireEvent.click(screen.getByRole('button', { name:'Verify email & claim 500 tokens' }));
    await waitFor(() => expect(mockDispatch).toHaveBeenCalledWith({ type:'refresh-user' }));
    expect(axiosInstance.post).toHaveBeenCalledWith('/auth/verify-email', { code:'abc123' });
});
test('shows expired-code errors and offers resend', async () => {
    axiosInstance.post.mockRejectedValueOnce({ response:{ data:{ message:'Code expired' } } });
    render(<EmailVerificationNotice />);
    fireEvent.click(screen.getByRole('button', { name:'Verify email' }));
    fireEvent.change(screen.getByRole('textbox'), { target:{ value:'expired' } });
    fireEvent.click(screen.getByRole('button', { name:'Verify email & claim 500 tokens' }));
    await screen.findByText('Code expired');
    expect(mockDispatch).not.toHaveBeenCalled();
    axiosInstance.post.mockResolvedValueOnce({ data:{ message:'Sent' } });
    fireEvent.click(screen.getByText('Resend code'));
    await screen.findByText('Sent');
    expect(axiosInstance.post).toHaveBeenLastCalledWith('/auth/resend-verification', {});
});
