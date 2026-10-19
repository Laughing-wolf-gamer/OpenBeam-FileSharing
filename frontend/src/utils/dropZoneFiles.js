import { BASE_URL } from '../config';

const imageTypes = {
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
    webp: 'image/webp', bmp: 'image/bmp', svg: 'image/svg+xml', avif: 'image/avif',
};
const extension = name => String(name || '').split('.').pop().toLowerCase();
export const canPrintDropZoneFile = name => extension(name) === 'pdf' || Boolean(imageTypes[extension(name)]);

async function fetchDropZoneFile(fileId) {
    if (!fileId) throw new Error('This file is not available. Refresh the list and try again.');
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const response = await fetch(`${BASE_URL}/upload/drop-zone-binary/${encodeURIComponent(fileId)}`, {
        credentials: 'include', headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
        if (response.status === 401 || response.status === 403) throw new Error('Sign in to the Drop Zone owner account to access this file.');
        if (response.status === 404) throw new Error('This file has expired or is no longer available.');
        throw new Error('The file could not be loaded. Please try again.');
    }
    return response.blob();
}

export async function downloadDropZoneFile(fileId, filename) {
    const blob = await fetchDropZoneFile(fileId);
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename || 'download';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    // Give the browser time to start reading the object URL for the download.
    setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export async function printDropZoneFile(fileId, filename) {
    if (!canPrintDropZoneFile(filename)) throw new Error('Download this file and print it from its desktop application.');
    // Open during the click, before fetching, to retain the browser's user gesture.
    const view = window.open('', '_blank');
    if (!view) throw new Error('Allow pop-ups to open the print view, or download the file and print it locally.');
    view.opener = null;
    view.document.title = filename;
    view.document.body.textContent = 'Loading your file for printing...';
    let url;
    try {
        const blob = await fetchDropZoneFile(fileId);
        if (view.closed) return;
        const ext = extension(filename);
        // Force a document/image type instead of allowing uploaded HTML to execute.
        url = URL.createObjectURL(new Blob([blob], { type: ext === 'pdf' ? 'application/pdf' : imageTypes[ext] }));
        if (ext === 'pdf') {
            // Native PDF viewers handle pagination and their own Print command.
            view.location.replace(url);
        } else {
            const doc = view.document;
            doc.body.textContent = '';
            const style = doc.createElement('style');
            style.textContent = 'body{margin:24px;font-family:Arial,sans-serif;background:white;color:#20243c}nav{margin-bottom:20px}button,a{margin-right:16px}img{display:block;max-width:100%;height:auto;margin:auto}@media print{nav{display:none}body{margin:0}img{max-width:100%;max-height:95vh;object-fit:contain}}';
            doc.head.appendChild(style);
            const toolbar = doc.createElement('nav');
            const print = doc.createElement('button');
            print.textContent = 'Print';
            print.disabled = true;
            print.onclick = () => { view.focus(); view.print(); };
            const download = doc.createElement('a');
            download.href = url;
            download.download = filename;
            download.textContent = 'Download instead';
            const hint = doc.createElement('p');
            hint.textContent = 'Choose Print to select your printer and confirm the job.';
            toolbar.append(print, download, hint);
            const image = doc.createElement('img');
            image.alt = filename;
            image.onload = () => { print.disabled = false; };
            image.onerror = () => { hint.textContent = 'This image cannot be previewed here. Download it and print from an image application.'; };
            image.src = url;
            doc.body.append(toolbar, image);
        }
        // Do not revoke after a fixed delay while the user is still printing.
        const timer = setInterval(() => {
            if (view.closed) {
                clearInterval(timer);
                URL.revokeObjectURL(url);
            }
        }, 1000);
    } catch (error) {
        if (url) URL.revokeObjectURL(url);
        if (!view.closed) view.close();
        throw error;
    }
}
