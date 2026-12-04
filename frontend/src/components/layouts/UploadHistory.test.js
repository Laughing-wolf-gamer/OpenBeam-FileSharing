import { fireEvent, render, screen } from '@testing-library/react';
import UploadHistory from './UploadHistory';
import { useAuth } from '../../contexts/AuthContext';
import axiosInstance from '../../utils/axiosInstance';

jest.mock('react-router-dom', () => ({
	Link: ({ to, children }) => <a href={to}>{children}</a>,
}), { virtual: true });
jest.mock('../../contexts/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../utils/axiosInstance', () => ({ get: jest.fn() }));
jest.mock('../../config', () => ({ getOrCreateVisitorId: () => 'visitor' }));

test('shows live links and archived expired files, and loads the next account history page', async () => {
	useAuth.mockReturnValue({ user: { _id: 'owner' } });
	axiosInstance.get.mockResolvedValueOnce({ data: {
		files: [
			{ fileId: 'live', filename: 'Live file', status: 'active' },
			{ fileId: 'expired', filename: 'Expired file', status: 'expired', isArchived: true },
		],
		pagination: { totalPages: 2 },
	} }).mockResolvedValueOnce({ data: {
		files: [{ fileId: 'older', filename: 'Older file', status: 'expired' }],
		pagination: { totalPages: 2 },
	} });
	render(<UploadHistory />);

	expect(await screen.findByRole('link', { name: 'Live file' })).toHaveAttribute('href', '/download/live');
	expect(screen.getByText('Expired file')).toBeInTheDocument();
	expect(screen.queryByRole('link', { name: 'Expired file' })).not.toBeInTheDocument();
	fireEvent.click(screen.getByRole('button', { name: 'Next' }));
	expect(await screen.findByText('Older file')).toBeInTheDocument();
	expect(axiosInstance.get.mock.calls[1][1].params).toMatchObject({ page: 2, includeHistory: true, status: 'active,expired' });
});

test('only shows guest files in recent browser history and labels expired links', async () => {
	useAuth.mockReturnValue({ user: null });
	axiosInstance.get.mockResolvedValueOnce({ data: { files: [
		{ fileId: 'guest', filename: 'Guest file', expiresAt: '2000-01-01' },
		{ fileId: 'account', filename: 'Account file', userId: 'owner' },
	] } });
	render(<UploadHistory />);

	expect(await screen.findByText('Guest file')).toBeInTheDocument();
	expect(screen.getByText('Expired')).toBeInTheDocument();
	expect(screen.queryByText('Account file')).not.toBeInTheDocument();
});
