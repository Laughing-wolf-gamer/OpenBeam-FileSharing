import { canPrintDropZoneFile, downloadDropZoneFile, printDropZoneFile } from './dropZoneFiles';

jest.mock('../config', () => ({ BASE_URL: 'https://api.example.test/api' }));

let view;
beforeEach(() => {
    jest.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
    view = {
        document: document.implementation.createHTMLDocument(''),
        opener: window, closed: false, location: { replace: jest.fn() },
        close: jest.fn(), focus: jest.fn(), print: jest.fn(),
    };
    jest.spyOn(window, 'open').mockReturnValue(view);
    global.fetch = jest.fn().mockResolvedValue({ ok: true, blob: async () => new Blob(['file contents']) });
    URL.createObjectURL = jest.fn().mockReturnValue('blob:test-file');
    URL.revokeObjectURL = jest.fn();
});
afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
});

test('PDF print view is opened synchronously, then loads the authenticated PDF', async () => {
    localStorage.setItem('token', 'test-token');
    const pending = printDropZoneFile('file 1', 'Report.pdf');
    expect(window.open).toHaveBeenCalledWith('', '_blank');
    expect(view.opener).toBeNull();
    await pending;
    expect(fetch).toHaveBeenCalledWith('https://api.example.test/api/upload/drop-zone-binary/file%201', {
        credentials: 'include', headers: { Authorization: 'Bearer test-token' },
    });
    expect(view.location.replace).toHaveBeenCalledWith('blob:test-file');
    expect(view.print).not.toHaveBeenCalled();
    jest.advanceTimersByTime(120000);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    view.closed = true;
    jest.advanceTimersByTime(1000);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test-file');
});

test('images print only after loading and an explicit Print click', async () => {
    await printDropZoneFile('image', '<sample>.png');
    const button = view.document.querySelector('button');
    expect(button.disabled).toBe(true);
    expect(view.print).not.toHaveBeenCalled();
    const image = view.document.querySelector('img');
    image.onload();
    expect(button.disabled).toBe(false);
    button.click();
    expect(view.print).toHaveBeenCalledTimes(1);
    expect(view.document.querySelector('a').download).toBe('<sample>.png');
    expect(view.document.querySelector('sample')).toBeNull();
});

test('blocked popups show an actionable error without fetching the file', async () => {
    window.open.mockReturnValue(null);
    await expect(printDropZoneFile('file', 'Report.pdf')).rejects.toThrow('Allow pop-ups');
    expect(fetch).not.toHaveBeenCalled();
});

test('failed file access closes the empty window and reports the failure', async () => {
    fetch.mockResolvedValue({ ok: false, status: 404 });
    await expect(printDropZoneFile('file', 'Report.pdf')).rejects.toThrow('expired');
    expect(view.close).toHaveBeenCalledTimes(1);
    expect(URL.createObjectURL).not.toHaveBeenCalled();
});

test('all file types can be downloaded with the original filename', async () => {
    sessionStorage.setItem('token', 'session-token');
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await downloadDropZoneFile('document', 'Project.docx');
    const anchor = click.mock.instances[0];
    expect(anchor.download).toBe('Project.docx');
    expect(anchor.href).toBe('blob:test-file');
    expect(window.open).not.toHaveBeenCalled();
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer session-token');
    jest.advanceTimersByTime(60000);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test-file');
});

test('documents requiring a desktop application are download-only', async () => {
    expect(canPrintDropZoneFile('Project.docx')).toBe(false);
    expect(canPrintDropZoneFile('Scan.tiff')).toBe(false);
    await expect(printDropZoneFile('file', 'Project.docx')).rejects.toThrow('desktop application');
    expect(window.open).not.toHaveBeenCalled();
});

test('unauthorized downloads show an owner sign-in error', async () => {
    fetch.mockResolvedValue({ ok: false, status: 403 });
    await expect(downloadDropZoneFile('file', 'Report.pdf')).rejects.toThrow('owner account');
    expect(URL.createObjectURL).not.toHaveBeenCalled();
});
