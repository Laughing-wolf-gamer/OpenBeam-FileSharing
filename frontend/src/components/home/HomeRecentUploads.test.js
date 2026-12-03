import { render, screen } from '@testing-library/react';
import HomeRecentUploads from './HomeRecentUploads';

let mockUser;
let mockUploads;

jest.mock('react-router-dom', () => ({
	Link: ({ to, ...props }) => <a href={to} {...props} />,
}), { virtual: true });
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock('../../contexts/UploadingContext', () => ({ useUploading: () => ({ RecentUploads: mockUploads }) }));

test('shows up to five recent files for the current account and hides them at sign-out', () => {
	mockUser = { _id: 'current-owner' };
	mockUploads = [
		{ fileId: 'other', filename: 'Another account.pdf', userId: 'previous-owner' },
		{ fileId: 'expired', filename: 'Expired.pdf', userId: 'current-owner', expiresAt: '2000-01-01' },
		...Array.from({ length: 5 }, (_, index) => ({
			fileId: `file-${index}`,
			filename: `File ${index}.pdf`,
			userId: 'current-owner',
		})),
	];
	const { rerender } = render(<HomeRecentUploads />);

	expect(screen.getAllByRole('listitem')).toHaveLength(5);
	expect(screen.getByRole('link', { name: 'File 0.pdf' })).toHaveAttribute('href', '/download/file-0');
	expect(screen.getByRole('link', { name: 'View all recent uploads' })).toHaveAttribute('href', '/recent-file');
	expect(screen.queryByRole('link', { name: 'Expired.pdf' })).toBeNull();
	expect(screen.queryByText('Another account.pdf')).toBeNull();

	mockUser = null;
	rerender(<HomeRecentUploads />);
	expect(screen.queryByRole('region', { name: 'Recent uploads' })).toBeNull();
});
