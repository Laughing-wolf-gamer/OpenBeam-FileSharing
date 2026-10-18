import { render, screen } from '@testing-library/react';
import SharingGuide from './SharingGuide';

test('sharing guide exposes readable content and accessible headings', () => {
    const { container } = render(<SharingGuide />);
    const section = screen.getByRole('region', { name: 'A practical guide to sharing files with OpenBeam' });
    expect(section.textContent.trim().split(/\s+/).length).toBeGreaterThan(400);
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(6);
    expect(container.querySelector('.sr-only')).toBeNull();
    expect(screen.getByRole('link', { name: 'Upload files' }).getAttribute('href')).toBe('/upload');
    expect(screen.getByRole('link', { name: 'Share a folder' }).getAttribute('href')).toBe('/folder-upload');
});
