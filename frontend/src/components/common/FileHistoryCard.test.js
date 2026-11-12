import { render, screen } from '@testing-library/react';
import FileHistoryCard, { isUnavailableFile } from './FileHistoryCard';

test.each(['deleted', 'expired'])('shows %s records without file actions', status => {
    const file = { filename: 'old.txt', status, isArchived: true, size: 20 };
    render(<FileHistoryCard file={file} />);
    expect(screen.getByText(status === 'expired' ? 'Expired' : 'Deleted')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
    expect(isUnavailableFile(file)).toBe(true);
});
test('expired live files are unavailable but active files remain selectable', () => {
    expect(isUnavailableFile({ expiresAt: '2000-01-01' })).toBe(true);
    expect(isUnavailableFile({ status: 'active', expiresAt: '2099-01-01' })).toBe(false);
});
