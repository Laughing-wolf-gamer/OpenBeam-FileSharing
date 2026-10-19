import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ForgotPasswordPage } from './ForgotPasswordPage';
import axiosInstance from '../utils/axiosInstance';

const mockOpen = jest.fn();
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({ useNavigate:() => mockNavigate }), { virtual:true });
jest.mock('../components/overlays/AuthOverlay', () => ({ useAuthOverlay:() => ({ open:mockOpen }) }));
jest.mock('../utils/axiosInstance', () => ({ post:jest.fn() }));
beforeEach(() => { jest.clearAllMocks(); });
async function reachPasswordStep() {
    axiosInstance.post.mockResolvedValueOnce({ data:{} });
    render(<ForgotPasswordPage />);
    fireEvent.change(screen.getByLabelText('Email address'), { target:{ value:'user@example.com' } });
    fireEvent.click(screen.getByText('Send reset code'));
    await screen.findByLabelText('Verification code');
    axiosInstance.post.mockResolvedValueOnce({ data:{ resetToken:'reset-token' } });
    fireEvent.change(screen.getByLabelText('Verification code'), { target:{ value:'123456' } });
    fireEvent.click(screen.getByRole('button', { name:'Verify code' }));
    await screen.findByLabelText('New password');
}
test('guides the user through verification to a stable success screen', async () => {
    await reachPasswordStep();
    expect(axiosInstance.post).toHaveBeenCalledWith('auth/verify-reset-otp', { email:'user@example.com', otp:'123456' });
    fireEvent.change(screen.getByLabelText('New password'), { target:{ value:'password123' } });
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target:{ value:'password123' } });
    axiosInstance.post.mockResolvedValueOnce({ data:{} });
    fireEvent.click(screen.getByText('Reset password'));
    await screen.findByText('Password updated');
    expect(axiosInstance.post).toHaveBeenLastCalledWith('auth/reset-password', { email:'user@example.com', resetToken:'reset-token', newPassword:'password123' });
    fireEvent.click(screen.getByRole('button', { name:'Sign in' }));
    expect(mockOpen).toHaveBeenCalledWith('login');
});
test('keeps the form in place when passwords differ or the reset session expires', async () => {
    await reachPasswordStep();
    fireEvent.change(screen.getByLabelText('New password'), { target:{ value:'password123' } });
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target:{ value:'different123' } });
    fireEvent.click(screen.getByText('Reset password'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Your passwords do not match.');
    expect(axiosInstance.post).toHaveBeenCalledTimes(2);
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target:{ value:'password123' } });
    axiosInstance.post.mockRejectedValueOnce({ response:{ data:{ message:'Reset session expired' } } });
    fireEvent.click(screen.getByText('Reset password'));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Reset session expired'));
    expect(screen.getByLabelText('New password').value).toBe('password123');
});
