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
test('submits code and refreshes the balance after verification', async () => {
    axiosInstance.post.mockResolvedValue({ data:{ message:'Verified' } });
    render(<EmailVerificationNotice />);
    fireEvent.click(screen.getByText('Finish verification'));
    fireEvent.change(screen.getByRole('textbox'), { target:{ value:'abc123' } });
    fireEvent.click(screen.getByText('Verify email'));
    await waitFor(() => expect(mockDispatch).toHaveBeenCalledWith({ type:'refresh-user' }));
    expect(axiosInstance.post).toHaveBeenCalledWith('/auth/verify-email', { code:'abc123' });
});
test('shows expired-code errors and offers resend', async () => {
    axiosInstance.post.mockRejectedValueOnce({ response:{ data:{ message:'Code expired' } } });
    render(<EmailVerificationNotice />);
    fireEvent.click(screen.getByText('Finish verification'));
    fireEvent.change(screen.getByRole('textbox'), { target:{ value:'expired' } });
    fireEvent.click(screen.getByText('Verify email'));
    await screen.findByText('Code expired');
    expect(mockDispatch).not.toHaveBeenCalled();
    axiosInstance.post.mockResolvedValueOnce({ data:{ message:'Sent' } });
    fireEvent.click(screen.getByText('Resend code'));
    await screen.findByText('Sent');
    expect(axiosInstance.post).toHaveBeenLastCalledWith('/auth/resend-verification', {});
});
