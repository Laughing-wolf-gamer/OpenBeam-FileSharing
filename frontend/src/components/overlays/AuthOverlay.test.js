import { fireEvent, render, screen, within } from '@testing-library/react';
import { AuthOverlayProvider, useAuthOverlay } from './AuthOverlay';

jest.mock('react-router-dom', () => ({
	useLocation: () => ({ pathname: '/upload' }),
}), { virtual: true });
jest.mock('@react-oauth/google', () => ({ GoogleOAuthProvider: ({ children }) => children }));
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
jest.mock('../../contexts/UploadingContext', () => ({ useUploading: () => ({ uploading: false }) }));
jest.mock('../layouts/LoginAuth', () => ({
	LoginAuth: ({ onSwitchMode }) => <button onClick={() => onSwitchMode('signup')}>Sign up</button>,
}));
jest.mock('../layouts/SignupAuth', () => ({
	SignupAuth: ({ onSwitchMode }) => <button onClick={() => onSwitchMode('login')}>Sign in</button>,
}));

const reason = 'Sign in to combine the selected files into a ZIP archive.';

function OpenButtons() {
	const { open } = useAuthOverlay();
	return (
		<>
			<button onClick={() => open('login', reason)}>Create ZIP</button>
			<button onClick={() => open('login')}>Log in</button>
		</>
	);
}

test('keeps the reason when switching forms and clears it on a new plain login', async () => {
	render(<AuthOverlayProvider><OpenButtons /></AuthOverlayProvider>);

	fireEvent.click(screen.getByRole('button', { name: 'Create ZIP' }));
	const dialog = within(screen.getByRole('dialog', { description: reason }));
	fireEvent.click(await dialog.findByRole('button', { name: 'Sign up' }));
	expect(await dialog.findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
	expect(dialog.getByText(reason)).toBeInTheDocument();

	fireEvent.click(dialog.getByRole('button', { name: 'Close' }));
	fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
	expect(screen.getByRole('dialog')).not.toHaveAccessibleDescription();
});

test('shows the explanation supplied by an upload sign-in event', () => {
	render(<AuthOverlayProvider />);
	fireEvent(window, new CustomEvent('auth:open-login', { detail: { reason } }));
	expect(screen.getByRole('dialog', { description: reason })).toBeInTheDocument();
});
