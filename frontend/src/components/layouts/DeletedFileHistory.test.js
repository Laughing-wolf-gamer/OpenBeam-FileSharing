import { fireEvent, render, screen } from '@testing-library/react';
import DeletedFileHistory from './DeletedFileHistory';
import axiosInstance from '../../utils/axiosInstance';
jest.mock('../../utils/axiosInstance', () => ({ get: jest.fn() }));
test('history loads only when opened and has no download action for deleted files', async () => {
    axiosInstance.get.mockResolvedValue({ data: { items: [{ _id: 'archived', filename: 'deleted-example.txt', size: 20, downloadCount: 3, deletedAt: '2026-11-12' }], total: 1 } });
    render(<DeletedFileHistory />);
    expect(axiosInstance.get).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'View deleted-file history' }));
    expect(await screen.findByText('deleted-example.txt')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /download/i })).toBeNull();
});
