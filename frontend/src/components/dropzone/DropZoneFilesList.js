import { useEffect, useState } from 'react';
import { RefreshCw, Printer, Trash, Download } from 'lucide-react';
import { formatBytes } from '../../utils/fileUtils';
import { useExpirationCountdown } from '../../hooks/useExpirationCountdown';
import { useDispatch } from 'react-redux';
import { deleteUploads } from '../../store-slice/upload-slice';
import logger from '../../utils/logger.utils';
import { Button } from '../ui/Button';
import { canPrintDropZoneFile, downloadDropZoneFile, printDropZoneFile } from '../../utils/dropZoneFiles';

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

            <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">Print PDFs and images on demand, or download any file to print from your device. For PDFs, use the print button in the PDF viewer.</p>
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

    const [busy, setBusy] = useState('');
    const [error, setError] = useState('');
    const canPrintThisFile = canPrintDropZoneFile(name);

    const runAction = async (action) => {
        setError('');
        setBusy(action);
        try {
            if (action === 'print') await printDropZoneFile(item.fileId, name);
            else await downloadDropZoneFile(item.fileId, name);
        } catch (err) {
            logger.error('Drop Zone file action failed:', err);
            setError(err.message || 'Unable to open this file. Please try again.');
        } finally {
            setBusy('');
        }
    };
    const isExpired = expirationText === "Expired";
    
    useEffect(() => {
        if (isExpired) {
            dispatch(deleteUploads(item.fileId));
        }
    }, [expirationText, dispatch, item.fileId, isExpired]);

    return (
        <li className="py-3 px-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-900 transition">
            <div className="min-w-0 flex-1">
                <div className="font-medium text-gray-900 dark:text-white truncate">
                    {name}
                </div>
                {!canPrintThisFile && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Download and open in its application to print.</p>}
                {error && <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>}
                <div className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 flex flex-wrap gap-x-2 gap-y-1 items-center">
                    {typeof size === 'number' ? formatBytes(size) : '—'}
                    {when && <span>• {new Date(when).toLocaleString()}</span>}
                    <span title={expiresAt ? new Date(expiresAt).toLocaleString() : undefined}>
                        • {expirationText}
                    </span>
                </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0 text-gray-600 dark:text-gray-300">
                {canPrintThisFile && item.fileId && (
                    <button
                        type="button"
                        onClick={() => runAction('print')}
                        disabled={Boolean(busy) || isExpired}
                        className="group inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border bg-white dark:bg-gray-900 hover:bg-pink-50 dark:hover:bg-gray-700 transition"
                        title="Open the file to select a printer and confirm printing"
                    >
                        <Printer className="h-4 w-4 transition-transform duration-200 group-hover:scale-125 group-hover:text-pink-500" />
                        {busy === 'print' ? 'Opening...' : 'Print'}
                    </button>
                )}
                {item.fileId && (
                    <button type="button" onClick={() => runAction('download')} disabled={Boolean(busy) || isExpired}
                        className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50">
                        <Download className="h-4 w-4" />
                        {busy === 'download' ? 'Downloading...' : 'Download'}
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
