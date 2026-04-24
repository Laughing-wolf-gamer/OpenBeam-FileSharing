import { useEffect, useRef, useState } from 'react';
import { Link as LinkIcon, Copy, RefreshCw, Printer, Eye, X, Trash } from 'lucide-react';
import { formatBytes } from '../../utils/fileUtils';
import { useExpirationCountdown } from '../../hooks/useExpirationCountdown';
import { useDispatch } from 'react-redux';
import { deleteUploads } from '../../store-slice/upload-slice';
import logger from '../../utils/logger.utils';
import { isBrowser } from '../../utils/browser';
import { Button } from '../ui/Button';

const getExt = (name = '') => (name.split('.').pop() || '').toLowerCase();
const isImageExt = (ext) => ['png','jpg','jpeg','gif','webp','bmp','svg','tif','tiff','ico','avif'].includes(ext);
const isPdfExt = (ext) => ext === 'pdf';
const buildPdfUrl = (url) => {
    try {
        const hasHash = url.includes('#');
        return url + (hasHash ? '&' : '#') + 'toolbar=1&navpanes=0&scrollbar=1';
    } catch { return url; }
};
const buildDocsViewerUrl = (url) => `https://docs.google.com/viewer?embedded=1&url=${encodeURIComponent(url)}`;

const openPrintView = (fileUrl, { filename }) => {
    try {
        const ext = getExt(filename);
        const isImg = isImageExt(ext);
        const isPdf = isPdfExt(ext);
        const src = isImg ? fileUrl : (isPdf ? buildPdfUrl(fileUrl) : buildDocsViewerUrl(fileUrl));
		if(!isBrowser) {
			return;
		}
		const w = window.open('', '_blank', 'noopener,noreferrer');
		if (!w) {
			window.open(fileUrl, '_blank', 'noopener,noreferrer');
			return;
		}

        const content = `
            <!doctype html>
            <html>
                <head>
                    <meta charset="utf-8" />
                    <title>${(filename || 'Document').replace(/</g, '&lt;')}</title>
                    <style>
                        html, body { height: 100%; margin: 0; background: #fff; }
                        .fit { position: fixed; inset: 0; border: 0; width: 100%; height: 100%; }
                        .img { object-fit: contain; background: #fff; }
                        .print-btn { position: absolute; top: 16px; right: 16px; z-index: 10; padding: 8px 16px; background: #6366f1; color: #fff; border: none; border-radius: 4px; font-size: 16px; cursor: pointer; }
                        @media print {
                            .print-btn { display: none; }
                            .fit { position: static; width: 100%; height: 100vh; }
                            body { margin: 0; }
                        }
                    </style>
                </head>
                <body>
                    <button class="print-btn" onclick="window.print()">Print</button>
                    ${isImg
                        ? `<img src="${src}" alt="Preview" class="fit img" />`
                        : `<iframe src="${src}" class="fit"></iframe>`
                    }
                    <script>
                        // Try to auto-print, but always show the button for manual printing
                        setTimeout(function(){ try { window.print(); } catch(e){} }, 400);
                    </script>
                </body>
            </html>
        `;

        w.document.open();
        w.document.write(content);
        w.document.close();
    } catch (err) {
        // Fallback
        window.open(fileUrl, '_blank', 'noopener,noreferrer');
        logger.error('Error opening print view', err);
    }
};

const getAuthHeaders = () => {
	try {
		const token = localStorage.getItem('token') || sessionStorage.getItem('token');
		return token ? { Authorization: `Bearer ${token}` } : {};
	} catch(e) {
		logger.error('Error getting auth headers:', e);
		return {};
	}
};

const getBestBinaryUrl = (item) => {
	if (item?.fileUrl) return item.fileUrl;
	return null;
};

const DropZoneFilesList = ({
	files,
	filesLoading = false,
	onRefresh,
	refreshDisabled = false,
	emptyMessage = 'No files found yet. Ask others to scan your DropZone QR and send files here.'
}) => {
	const [preview, setPreview] = useState({ open: false, src: '', name: '', kind: '' });
	const objectUrlRef = useRef(null);

	const revokeObjectUrl = () => {
		if (objectUrlRef.current) {
			URL.revokeObjectURL(objectUrlRef.current);
			objectUrlRef.current = null;
		}
	};

	useEffect(() => {
		return () => revokeObjectUrl();
	}, []);

	const openPreview = async (item) => {
		revokeObjectUrl();

		const name = item.filename || item.name || 'Document';
		const ext = getExt(name);
		const isImg = isImageExt(ext);
		const isPdf = isPdfExt(ext);

		if (!isImg && !isPdf) return;

		const direct = getBestBinaryUrl(item);
		if (!direct) {
			// As a last resort open share link in new tab
			const link = item.shareUrl || item.downloadUrl || (item.fileId ? `${window.location.origin}/download/${item.fileId}` : null);
			if (link) window.open(link, '_blank', 'noopener,noreferrer');
			return;
		}

		try {
			const res = await fetch(direct, {
				method: 'GET',
				credentials: 'include',
				headers: {
					...getAuthHeaders(),
					// If backend supports it, ask for inline
					Accept: isImg ? 'image/*' : 'application/pdf',
				},
			});
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const buf = await res.arrayBuffer();
			const blob = new Blob([buf], { type: isImg ? 'image/*' : 'application/pdf' });
			const url = URL.createObjectURL(blob);
			objectUrlRef.current = url;

			setPreview({
				open: true,
				src: url,
				name,
				kind: isImg ? 'image' : 'pdf',
			});
		} catch (e) {
			window.open(direct, '_blank', 'noopener,noreferrer');
			logger.error('Error fetching file for preview:', e);
		}
	};

	const closePreview = () => {
		setPreview({ open: false, src: '', name: '', kind: '' });
		revokeObjectUrl();
	};

    return (
        <div className="rounded-xl p-2 bg-white dark:bg-gray-800">
            <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Files received in your DropZone
                </h2>
                <Button
                    type="button"
					variant='ghost'
					isLoading={filesLoading}
                    onClick={onRefresh}
                    disabled={refreshDisabled}
                    className="inline-flex items-center gap-2 text-sm px-3 py-1.5 rounded-md border bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-700 dark:text-white disabled:opacity-50"
                >
					{
						filesLoading ? (
							<>
								<RefreshCw className="h-4 w-4 animate-spin" />
								Loading...
							</>
						) : (
							<>
								<RefreshCw className="h-4 w-4" />
								Refresh
							</>
						)
					}
                </Button>
            </div>

            {filesLoading ? (
                <div className="text-sm text-gray-600 dark:text-gray-300">Loading files...</div>
            ) : Array.isArray(files) && files.length > 0 ? (
                <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                    {files.map((item, idx) => (
                        <DropZonefileSingle
                            key={item.fileId || item.id || item._id || idx}
                            item={item}
                            onPreview={() => openPreview(item)}
                        />
                    ))}
                </ul>
            ) : (
                <div className="text-sm text-gray-600 dark:text-gray-300">
                    {emptyMessage}
                </div>
            )}

            {preview.open && (
                <div
                    className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
                    onClick={closePreview}
                    role="dialog"
                    aria-modal="true"
                >
                    <div
                        className="relative w-full max-w-5xl h-[80vh] rounded-lg overflow-hidden  bg-white dark:bg-gray-900"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="absolute top-2 right-2 flex items-center gap-2 z-10 dark:text-white">
                            {preview.kind === 'image' && (
                                <button
                                    type="button"
                                    onClick={async () => {
                                        try {
                                            const response = await fetch(preview.src);
                                            const blob = await response.blob();
                                            // Use the actual MIME type (e.g. image/png, image/jpeg)
                                            const mimeType = blob.type.startsWith('image/') ? blob.type : 'image/png';
                                            if (!navigator.clipboard || !window.ClipboardItem) {
                                                alert('Clipboard image copy is not supported in this browser.');
                                                return;
                                            }
                                            await navigator.clipboard.write([
                                                new window.ClipboardItem({ [mimeType]: blob })
                                            ]);
                                            alert('Image copied to clipboard!');
                                        } catch (err) {
                                            alert('Copy failed: ' + (err.message || err));
                                        }
                                    }}
                                    className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
                                    title="Copy Image"
                                >
                                    <Copy className="h-4 w-4" />
                                    Copy Image
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => openPrintView(preview.src, { filename: preview.name })}
                                className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
                                title="Print"
                            >
                                <Printer className="h-4 w-4" />
                                Print
                            </button>
                            <button
                                type="button"
                                onClick={closePreview}
                                className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
                                title="Close"
                            >
                                <X className="h-4 w-4" />
                                Close
                            </button>
                        </div>
                        {preview.kind === 'image' ? (
                            <img
                                src={preview.src}
                                alt={preview.name}
                                className="w-full h-full object-contain bg-white dark:bg-gray-900"
                            />
                        ) : (
                            <iframe
                                title={preview.name}
                                src={preview.src}
                                className="w-full h-full"
                                allow="clipboard-write; autoplay"
                            />
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const DropZonefileSingle = ({ item, onPreview }) => {
    const dispatch = useDispatch();
    const expirationText = useExpirationCountdown(item?.expiresAt);
    const name = item.filename || item.name || 'Unnamed';
    const size = typeof item.size === 'number' ? item.size : item.totalSize;
    const when = item.uploadedAt || item.createdAt || item.updatedAt;
    const expiresAt = item.expiresAt || item.expireAt || item.expirationAt || item.expiration;
    const link = item.shareUrl || item.downloadUrl || (item.fileId ? `${window.location.origin}/download/${item.fileId}` : null);
    const directPrintLink = item.fileUrl || link;

    const ext = getExt(name);
    const canPreview = isImageExt(ext) || isPdfExt(ext);

    const onPrint = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!directPrintLink) return;
        openPrintView(directPrintLink, { filename: name });
    };
    const isExpired = expirationText === "Expired";
    
    useEffect(() => {
        if (isExpired) {
            dispatch(deleteUploads(item.fileId));
        }
    }, [expirationText, dispatch, item.fileId, isExpired]);

    return (
        <li className="py-3 px-2 flex flex-row md:flex-col md:items-center md:justify-between gap-2 md:gap-4 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-900 transition">
            <div className="min-w-0 flex-1">
                <div className="font-medium text-gray-900 dark:text-white truncate">
                    {name}
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 flex flex-wrap gap-x-2 gap-y-1 items-center">
                    {typeof size === 'number' ? formatBytes(size) : '—'}
                    {when && <span>• {new Date(when).toLocaleString()}</span>}
                    <span title={expiresAt ? new Date(expiresAt).toLocaleString() : undefined}>
                        • {expirationText}
                    </span>
                </div>
            </div>
            <div className="flex flex-row justify-between items-center gap-2 shrink-0 text-gray-600 dark:text-gray-300">
                {canPreview && (
                    <button
                        type="button"
                        onClick={onPreview}
                        className="group inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border bg-white dark:bg-gray-900 hover:bg-blue-50 dark:hover:bg-gray-700 transition"
                        title="Preview"
                    >
                        <Eye className="h-4 w-4 transition-transform duration-200 group-hover:scale-125 group-hover:text-indigo-500" />
                        Preview
                    </button>
                )}
                {link && (
                    <button
                        type="button"
                        onClick={() => navigator.clipboard.writeText(link)}
                        className="group inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border bg-white dark:bg-gray-900 hover:bg-green-50 dark:hover:bg-gray-700 transition"
                        title="Copy link"
                    >
                        <Copy className="h-4 w-4 transition-transform duration-200 group-hover:scale-125 group-hover:text-green-500" />
                        Copy
                    </button>
                )}
                {directPrintLink && (
                    <button
                        type="button"
                        onClick={onPrint}
                        className="group inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border bg-white dark:bg-gray-900 hover:bg-pink-50 dark:hover:bg-gray-700 transition"
                        title="Print"
                    >
                        <Printer className="h-4 w-4 transition-transform duration-200 group-hover:scale-125 group-hover:text-pink-500" />
                        Print
                    </button>
                )}
                {item.fileUrl && (
                    <button
                        onClick={()=> dispatch(deleteUploads(item.fileId))}
                        className="group inline-flex items-center text-red-400 gap-1.5 text-xs px-2.5 py-1.5 rounded-md border bg-white dark:bg-gray-900 hover:bg-red-50 dark:hover:bg-gray-700 transition"
                        title="Delete"
                    >
                        <Trash className="h-4 w-4 transition-transform duration-200 group-hover:scale-125 group-hover:text-red-600" />
                        Delete
                    </button>
                )}
                {link && (
                    <a
                        href={link}
                        target="_blank"
                        rel="noreferrer"
                        className="group inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border bg-white dark:bg-gray-900 hover:bg-blue-50 dark:hover:bg-gray-700 transition"
                        title="Open link"
                    >
                        <LinkIcon className="h-4 w-4 transition-transform duration-200 group-hover:scale-125 group-hover:text-blue-500" />
                        Open
                    </a>
                )}
            </div>
        </li>
    );
};

export default DropZoneFilesList;