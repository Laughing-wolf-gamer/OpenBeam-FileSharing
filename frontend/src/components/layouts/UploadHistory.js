import { FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOrCreateVisitorId } from '../../config';
import { useAuth } from '../../contexts/AuthContext';
import axiosInstance from '../../utils/axiosInstance';

const PAGE_SIZE = 8;

export default function UploadHistory() {
	const { user, isLoading } = useAuth();
	const userId = user?._id || user?.id;
	const owner = userId || 'guest';
	const [selection, setSelection] = useState(null);
	const page = selection?.owner === owner ? selection.page : 1;
	const [result, setResult] = useState(null);
	const [retry, setRetry] = useState(0);
	const history = result?.owner === owner && result?.page === page && result?.retry === retry ? result : null;

	useEffect(() => {
		if (isLoading) return;
		const controller = new AbortController();
		const endpoint = userId ? '/upload/get-uploads-user' : '/upload/get-uploads-unique-id';
		const params = userId
			? { includeHistory: true, status: 'active,expired', page, limit: PAGE_SIZE }
			: { uniqueId: getOrCreateVisitorId() };

		axiosInstance.get(endpoint, { params, signal: controller.signal })
			.then(({ data }) => {
				if (controller.signal.aborted) return;
				const uploads = Array.isArray(data?.files) ? data.files : [];
				const files = uploads.filter((file) => file.fileId && (
					userId
						? file.status === 'active' || file.status === 'expired'
						: !file.userId && file.fileType !== 'folder' && !file.dropzoneFile
				));
				setResult({ owner, page, retry, files, pages: data?.pagination?.totalPages || 1 });
			})
			.catch(() => {
				if (!controller.signal.aborted) setResult({ owner, page, retry, error: true });
			});
		return () => controller.abort();
	}, [isLoading, owner, page, retry, userId]);

	if (isLoading || !history) return <p role="status" className="p-4 text-sm">Loading upload history…</p>;
	if (history.error) return (
		<div className="p-4 text-sm">
			<p role="alert">Upload history couldn’t be loaded.</p>
			<button type="button" className="mt-2 font-semibold underline" onClick={() => setRetry((value) => value + 1)}>Try again</button>
		</div>
	);

	return (
		<div className="p-4 text-gray-900 dark:text-gray-100">
			{history.files.length ? (
				<ul className="divide-y divide-gray-200 dark:divide-gray-700">
					{history.files.map((file) => {
						const expired = file.status === 'expired' || Boolean(file.expiresAt && new Date(file.expiresAt).getTime() <= Date.now());
						const filename = file.filename || 'Untitled file';
						return (
							<li key={file.fileId} className="flex items-center gap-3 py-3 text-sm">
								<FileText className="h-4 w-4 shrink-0 text-gray-500 dark:text-gray-400" aria-hidden="true" />
								<div className="min-w-0 flex-1 break-words">
									{expired ? filename : (
										<Link className="font-medium hover:underline" to={`/download/${encodeURIComponent(file.fileId)}`}>{filename}</Link>
									)}
								</div>
								<span className={`shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${expired ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200' : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'}`}>
									{expired ? 'Expired' : 'Live'}
								</span>
							</li>
						);
					})}
				</ul>
			) : (
				<p className="py-3 text-sm text-gray-600 dark:text-gray-300">
					{userId ? 'No live or expired uploads on this page.' : 'No recent uploads found in this browser.'}
				</p>
			)}
			{history.pages > 1 && (
				<nav aria-label="Upload history pages" className="mt-3 flex items-center justify-between gap-2 text-sm">
					<button type="button" className="rounded border px-2 py-1 disabled:opacity-50" disabled={page === 1} onClick={() => setSelection({ owner, page: page - 1 })}>Previous</button>
					<span>Page {page} of {history.pages}</span>
					<button type="button" className="rounded border px-2 py-1 disabled:opacity-50" disabled={page >= history.pages} onClick={() => setSelection({ owner, page: page + 1 })}>Next</button>
				</nav>
			)}
		</div>
	);
}
