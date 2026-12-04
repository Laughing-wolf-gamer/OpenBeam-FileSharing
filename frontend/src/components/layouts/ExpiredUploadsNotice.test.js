import { fireEvent, render, screen } from '@testing-library/react';
import ExpiredUploadsNotice from './ExpiredUploadsNotice';
import { useAuth } from '../../contexts/AuthContext';
import axiosInstance from '../../utils/axiosInstance';

jest.mock('react-router-dom', () => ({
	Link: ({ to, children }) => <a href={to}>{children}</a>,
}), { virtual: true });
jest.mock('../../contexts/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../utils/axiosInstance', () => ({ get: jest.fn() }));
jest.mock('../../config', () => ({ getOrCreateVisitorId: () => 'guest-visitor' }));

test('shows expired account history again when the upload page reopens', async () => {
	useAuth.mockReturnValue({ user: { _id: 'owner' }, isLoading: false });
	axiosInstance.get.mockResolvedValue({ data: {
		files: [{ filename: 'archived.txt', status: 'expired' }],
		pagination: { total: 1 },
	} });

	const firstVisit = render(<ExpiredUploadsNotice />);
	expect(await screen.findByText('archived.txt')).toBeInTheDocument();
	expect(screen.getByRole('link', { name: 'View expired files' })).toHaveAttribute('href', '/files?status=expired');
	fireEvent.click(screen.getByRole('button', { name: 'Dismiss expired files notice' }));
	expect(screen.queryByText('archived.txt')).not.toBeInTheDocument();

	firstVisit.unmount();
	render(<ExpiredUploadsNotice />);
	expect(await screen.findByText('archived.txt')).toBeInTheDocument();
});

test('shows only expired guest uploads from recent uploads', async () => {
	useAuth.mockReturnValue({ user: null, isLoading: false });
	axiosInstance.get.mockResolvedValue({ data: { files: [
		{ filename: 'guest.txt', expiresAt: '2025-01-01T00:00:00Z' },
		{ filename: 'signed-in.txt', userId: 'owner', expiresAt: '2025-01-01T00:00:00Z' },
		{ filename: 'no-expiration.txt', expiresAt: null },
	] } });

	render(<ExpiredUploadsNotice />);
	expect(await screen.findByText('guest.txt')).toBeInTheDocument();
	expect(screen.queryByText('signed-in.txt')).not.toBeInTheDocument();
	expect(screen.queryByText('no-expiration.txt')).not.toBeInTheDocument();
});
