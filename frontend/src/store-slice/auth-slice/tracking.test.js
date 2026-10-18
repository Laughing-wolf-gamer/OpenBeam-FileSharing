import { registerUser, logInWithGoogle } from './index';
import axiosInstance from '../../utils/axiosInstance';
import { trackConversion } from '../../utils/analytics';
jest.mock('../../utils/axiosInstance', () => ({ post: jest.fn() }));
jest.mock('../../utils/analytics', () => ({ trackConversion: jest.fn() }));
beforeEach(() => jest.clearAllMocks());
const run = thunk => thunk(jest.fn(), () => ({}), undefined);
test('successful registration sends only the fixed event name', async () => {
    axiosInstance.post.mockResolvedValue({ data: { success: true, user: { email: 'private@example.com' }, token: 'private-token' } });
    await run(registerUser({ email: 'private@example.com', password: 'private-password' }));
    expect(trackConversion).toHaveBeenCalledWith('signup_completed');
    expect(trackConversion).toHaveBeenCalledTimes(1);
});
test('failed registration sends no conversion', async () => {
    axiosInstance.post.mockRejectedValue({ response: { data: { success: false } } });
    await run(registerUser({}));
    expect(trackConversion).not.toHaveBeenCalled();
});
test('Google returning login is not a signup; new-account response is', async () => {
    axiosInstance.post.mockResolvedValue({ data: { success: true, signupCompleted: false } });
    await run(logInWithGoogle({ token: 'private-token' }));
    expect(trackConversion).not.toHaveBeenCalled();
    axiosInstance.post.mockResolvedValue({ data: { success: true, signupCompleted: true } });
    await run(logInWithGoogle({ token: 'private-token' }));
    expect(trackConversion).toHaveBeenCalledWith('signup_completed');
});
