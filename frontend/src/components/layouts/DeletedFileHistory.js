import { useEffect, useState } from 'react';
import axiosInstance from '../../utils/axiosInstance';
import { formatBytes } from '../../utils/fileUtils';

const date = value => value ? new Date(value).toLocaleString() : 'Unavailable';
export default function DeletedFileHistory() {
    const [open, setOpen] = useState(false);
    const [page, setPage] = useState(1);
    const [revision, setRevision] = useState(0);
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    useEffect(() => {
        if (!open) return;
        let active = true;
        setLoading(true); setError('');
        axiosInstance.get('/upload/deleted-history', { params: { page } }).then(({ data: result }) => { if (active) setData(result); }).catch(() => { if (active) setError('Unable to load deleted-file history. Please try again.'); }).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [open, page, revision]);
    return <section className="my-6 rounded-xl border bg-white p-5 dark:border-gray-700 dark:bg-gray-800 dark:text-white">
        <button type="button" aria-expanded={open} aria-controls="deleted-file-history" onClick={() => setOpen(value => !value)} className="font-semibold text-primary-700 dark:text-primary-300">{open ? 'Hide deleted-file history' : 'View deleted-file history'}</button>
        {open && <div id="deleted-file-history" className="mt-4 space-y-3">
            <p className="text-sm text-gray-500 dark:text-gray-400">This is a record of deleted files, not a backup of their contents. Records remain until the archive retention period expires. Older records may have incomplete details.</p>
            <button disabled={loading} className="text-sm underline" onClick={() => setRevision(value => value + 1)}>Refresh history</button>
            {loading && <p role="status">Loading history…</p>}{error && <p role="alert">{error}</p>}
            {!loading && !error && data?.items.length === 0 && <p>No deleted files in your retained history.</p>}
            {!loading && !error && data?.items.map(file => <article key={file._id} className="rounded-lg border p-3 dark:border-gray-600"><h3 className="break-words font-medium">{file.filename}</h3><p className="text-xs text-gray-500">Deleted · {formatBytes(Number(file.size || 0))}</p><dl className="mt-2 grid gap-1 text-sm"><div><dt className="inline font-medium">Uploaded: </dt><dd className="inline">{date(file.uploadedAt)}</dd></div><div><dt className="inline font-medium">Deleted: </dt><dd className="inline">{date(file.deletedAt || file.createdAt)}</dd></div><div><dt className="inline font-medium">Downloads before deletion: </dt><dd className="inline">{file.downloadCount ?? 'Unavailable'}</dd></div><div><dt className="inline font-medium">History retained until: </dt><dd className="inline">{date(file.expiresAt)}</dd></div></dl></article>)}
            <div className="flex items-center gap-4 text-sm"><button disabled={loading || page === 1} onClick={() => setPage(value => value - 1)}>Previous</button><span>Page {page}</span><button disabled={loading || !data || page * 20 >= data.total} onClick={() => setPage(value => value + 1)}>Next</button></div>
        </div>}
    </section>;
}
