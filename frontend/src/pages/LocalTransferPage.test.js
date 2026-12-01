import { fireEvent, render, screen } from '@testing-library/react';
import { LocalTransferPage } from './LocalTransferPage';

test('selecting Windows versions points to the matching installers', () => {
	render(<LocalTransferPage />);

	const versionSelect = screen.getByLabelText('Choose your Windows version');
	const modernInstaller = 'https://github.com/Laughing-wolf-gamer/OpenBeam-FileSharing/releases/latest/download/OpenBeam-Local-Transfer-Setup.exe';
	const windows7Installer = 'https://github.com/Laughing-wolf-gamer/OpenBeam-FileSharing/releases/latest/download/OpenBeam-Local-Transfer-Windows-7-Setup.exe';

	expect(screen.getByRole('link', { name: 'Download for Windows 10' })).toHaveAttribute('href', modernInstaller);
	fireEvent.change(versionSelect, { target: { value: '11' } });
	expect(screen.getByRole('link', { name: 'Download for Windows 11' })).toHaveAttribute('href', modernInstaller);

	fireEvent.change(versionSelect, { target: { value: '7' } });
	expect(screen.getByRole('link', { name: 'Download for Windows 7' })).toHaveAttribute('href', windows7Installer);
	expect(screen.getByText(/older, unsupported Electron runtime/)).toBeInTheDocument();
});
