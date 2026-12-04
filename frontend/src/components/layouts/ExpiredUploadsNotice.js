import { Clock, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOrCreateVisitorId } from '../../config';
import { useAuth } from '../../contexts/AuthContext';
import axiosInstance from '../../utils/axiosInstance';

const PREVIEW_LIMIT = 3;

export default function ExpiredUploadsNotice() {
	const { user, isLoading } = useAuth();
	const userId = user?._id || user?.id;
	const owner = userId || 'guest';
	const [notice, setNotice] = useState(null);

	useEffect(() => {
		if (isLoading) return;

		const controller = new AbortController();
		const { signal } = controller;
		const endpoint = userId ? '/upload/get-uploads-user' : '/upload/get-uploads-unique-id';
		const params = userId
			? { includeHistory: true, status: 'expired', limit: PREVIEW_LIMIT }
			: { uniqueId: getOrCreateVisitorId() };

		axiosInstance.get(endpoint, { params, signal })
			.then(({ data }) => {
				if (signal.aborted) return;
				const files = Array.isArray(data?.files) ? data.files : [];
				const expiredFiles = userId
					? files.filter((file) => file.status === 'expired')
					: files.filter((file) => !file.userId && file.expiresAt && new Date(file.expiresAt).getTime() <= Date.now());
				setNotice({
					owner,
					total: userId ? data.pagination?.total ?? expiredFiles.length : expiredFiles.length,
					files: expiredFiles.slice(0, PREVIEW_LIMIT),
				});
			})
			.catch(() => {
				if (!signal.aborted) setNotice(null);
			});

		return () => controller.abort();
	}, [isLoading, owner, userId]);

	if (isLoading || notice?.owner !== owner || !notice.files.length) return null;

	return (
		<div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
			<Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
			<div className="min-w-0 flex-1" role="status">
				<p className="font-semibold">{notice.total} {notice.total === 1 ? 'file has' : 'files have'} expired</p>
				<p className="mt-1 break-words">{notice.files.map((file) => file.filename).filter(Boolean).join(', ')}</p>
				<Link to={userId ? '/files?status=expired' : '/recent-file'} className="mt-1 inline-block font-medium underline">
					{userId ? 'View expired files' : 'View recent uploads'}
				</Link>
			</div>
			<button type="button" onClick={() => setNotice(null)} aria-label="Dismiss expired files notice" className="rounded p-1 hover:bg-amber-500/15">
				<X className="h-4 w-4" aria-hidden="true" />
			</button>
		</div>
	);
}
