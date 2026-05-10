import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Printer, Trash } from 'lucide-react';
import { formatBytes } from '../../utils/fileUtils';
import { useExpirationCountdown } from '../../hooks/useExpirationCountdown';
import { useDispatch } from 'react-redux';
import { deleteUploads } from '../../store-slice/upload-slice';
import logger from '../../utils/logger.utils';
import { isBrowser } from '../../utils/browser';
import { BASE_URL } from '../../config';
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

const canUsePrint = () => {
    if (!isBrowser) return false;
    return typeof window !== 'undefined' && typeof window.print === 'function';
};

const useHasConnectedPrinter = () => {
    const [hasPrinter, setHasPrinter] = useState(false);

    useEffect(() => {
        if (!canUsePrint()) {
            setHasPrinter(false);
            return;
        }

        const printing = typeof navigator !== 'undefined' ? navigator.printing : null;
        if (printing && typeof printing.getPrinters === 'function') {
            printing
                .getPrinters()
                .then((printers) => setHasPrinter(Array.isArray(printers) && printers.length > 0))
                .catch(() => setHasPrinter(true));
            return;
        }
        setHasPrinter(true);
    }, []);

    return hasPrinter;
};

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
    if (item?.fileId) return `${BASE_URL}/upload/drop-zone-binary/${encodeURIComponent(item.fileId)}`;
	return null;
};

const DropZoneFilesList = ({
	files,
	filesLoading = false,
	onRefresh,
	refreshDisabled = false,
	emptyMessage = 'No files found yet. Ask others to scan your DropZone QR and send files here.'
}) => {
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
					<RefreshCw className={`h-4 w-4 transition-transform ${filesLoading ? 'animate-spin' : ''}`} />
						{filesLoading ? 'Refreshing...' : 'Refresh'}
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
                        />
                    ))}
                </ul>
            ) : (
                <div className="text-sm text-gray-600 dark:text-gray-300">
                    {emptyMessage}
                </div>
            )}
        </div>
    );
};

const DropZonefileSingle = ({ item }) => {
    const dispatch = useDispatch();
    const expirationText = useExpirationCountdown(item?.expiresAt);
    const name = item.filename || item.name || 'Unnamed';
    const size = typeof item.size === 'number' ? item.size : item.totalSize;
    const when = item.uploadedAt || item.createdAt || item.updatedAt;
    const expiresAt = item.expiresAt || item.expireAt || item.expirationAt || item.expiration;

	const hasConnectedPrinter = useHasConnectedPrinter();
	const ext = useMemo(() => getExt(name), [name]);
	const canPrintThisFile = isImageExt(ext) || isPdfExt(ext);
	const directPrintLink = getBestBinaryUrl(item);

	const onPrint = async (e) => {
		e.preventDefault();
		e.stopPropagation();
		if (!hasConnectedPrinter) return;
		if (!canPrintThisFile) return;
		if (!directPrintLink) return;

		try {
			const res = await fetch(directPrintLink, {
				method: 'GET',
				credentials: 'include',
				headers: {
					...getAuthHeaders(),
					Accept: isImageExt(ext) ? 'image/*' : 'application/pdf',
				},
			});
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const buf = await res.arrayBuffer();
			const blob = new Blob([buf], { type: isImageExt(ext) ? 'image/*' : 'application/pdf' });
			const url = URL.createObjectURL(blob);
			openPrintView(url, { filename: name });
			setTimeout(() => URL.revokeObjectURL(url), 60_000);
		} catch (err) {
			logger.error('Error fetching file for print:', err);
		}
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
                {hasConnectedPrinter && canPrintThisFile && directPrintLink && (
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
				{item.fileId && (
                    <button
					onClick={() => dispatch(deleteUploads(item.fileId))}
                        className="group inline-flex items-center text-red-400 gap-1.5 text-xs px-2.5 py-1.5 rounded-md border bg-white dark:bg-gray-900 hover:bg-red-50 dark:hover:bg-gray-700 transition"
                        title="Delete"
                    >
                        <Trash className="h-4 w-4 transition-transform duration-200 group-hover:scale-125 group-hover:text-red-600" />
                        Delete
                    </button>
                )}
            </div>
        </li>
    );
};

export default DropZoneFilesList;