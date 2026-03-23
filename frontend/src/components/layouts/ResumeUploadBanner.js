import { useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '../../contexts/ToastingContext';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { BASE_URL } from '../../config';
import { isBrowser } from '../../utils/browser';

const RESUME_NS = 'ob:resume:v1';

const readIndex = () => {
	try {
		return JSON.parse(localStorage.getItem(RESUME_NS) || '{"byId":{},"byFp":{}}');
	} catch {
		return { byId: {}, byFp: {} };
	}
};
const saveIndex = (idx) => {
  	try { localStorage.setItem(RESUME_NS, JSON.stringify(idx)); } catch {}
};
const clearPendingLocal = (fileId) => {
	const idx = readIndex();
	const fp = idx.byId?.[fileId]?.fingerprint;
	if (fp && idx.byFp?.[fp] === fileId) delete idx.byFp[fp];
	if (idx.byId?.[fileId]) delete idx.byId[fileId];
	saveIndex(idx);
};
const fingerprint = (file) => `${file?.name || ''}::${file?.size || 0}::${file?.lastModified || 0}`;

export default function ResumeUploadBanner({ onResume }) {
	const { toast } = useToast();
	const [pending, setPending] = useState([]);
	const fileInputRef = useRef(null);
	const [resumeTarget, setResumeTarget] = useState(null); // { fileId, fingerprint }

	// New: allow multi-pick to resume many pending uploads at once
	const multiInputRef = useRef(null);

	const refresh = () => {
		const idx = readIndex();
		const list = Object.entries(idx.byId || {}).map(([fileId, meta]) => ({
			fileId,
			fingerprint: meta?.fingerprint || '',
			totalChunks: meta?.totalChunks || 0,
			uploadedChunks: Array.isArray(meta?.uploadedChunks) ? meta.uploadedChunks : [],
		}));
		setPending(list);
	};

	useEffect(() => { refresh(); }, []);

	const items = useMemo(() => {
		return pending.map(p => {
			const [name, sizeStr] = String(p.fingerprint || '').split('::');
			const size = Number(sizeStr || 0);
			const pct = p.totalChunks ? Math.round(((p.uploadedChunks.length || 0) / p.totalChunks) * 100) : 0;
			return { ...p, name, size, pct };
		});
	}, [pending]);

	const handleResumeClick = (p) => {
		setResumeTarget({ fileId: p.fileId, fingerprint: p.fingerprint });
		fileInputRef.current?.click();
	};

	const onFilePicked = (e) => {
		// single-item resume (unchanged)
		const file = e.target.files?.[0];
		e.target.value = '';
		if (!file || !resumeTarget) return;

		const fp = fingerprint(file);
		if (fp !== resumeTarget.fingerprint) {
			toast('error', 'Selected file does not match the pending upload. Please pick the original file.');
			return;
		}
		onResume?.(file, resumeTarget.fileId);
		toast('info', `Added "${file.name}" back to the queue. Click Upload to resume.`);
		setResumeTarget(null);
	};

	// New: resume many by matching selected files to pending fingerprints
	const onFilesPickedBulk = (e) => {
		const files = Array.from(e.target.files || []);
		e.target.value = '';
		if (!files.length || !pending.length) return;

		// Build lookup map of pending by fingerprint
		const pendingByFp = new Map(pending.map(p => [p.fingerprint, p.fileId]));

		let matched = 0;
		for (const f of files) {
			const fp = fingerprint(f);
			const fileId = pendingByFp.get(fp);
			if (!fileId) continue;
			matched++;
			onResume?.(f, fileId);
		}
		if (matched === 0) {
			toast('warning', 'None of the selected files matched pending uploads.');
		} else {
			toast('success', `Queued ${matched} pending file(s). Click Upload to resume.`);
		}
	};

	const discard = async (fileId) => {
        try {
            // Call backend to remove server-side chunks
            const res = await fetch(`${BASE_URL}/upload/cancel`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fileId }),
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data?.message || 'Server failed to discard chunks');
            }
            const data = await res.json();
            toast('success', data?.removed ? 'Removed server chunks and pending entry.' : 'No server chunks found. Removed pending entry.');
        } catch (e) {
            toast('error', `Failed to remove server chunks: ${e.message}`);
        } finally {
            // Always clear local pending, even if server cleanup failed
            clearPendingLocal(fileId);
            refresh();
			if(isBrowser){
				// Notify page to clear saved form/merge settings if no pending remains
				window.dispatchEvent(new CustomEvent('resume:changed'));
			}
        }
    };

	if (!items.length) return null;

	return (
		<div className="mb-4">
			<Card>
				<CardHeader>
					<CardTitle>Resume pending uploads</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="flex items-center gap-2 mb-3">
						<button
							className="px-3 py-1 text-sm rounded-md bg-primary-600 text-white hover:bg-primary-700"
							onClick={() => multiInputRef.current?.click()}
						>
							Resume All (select multiple)
						</button>
					</div>
					<div className="space-y-2">
						{items.map(p => (
							<div key={p.fileId} className="flex items-center justify-between rounded-lg border border-gray-200 dark:border-gray-700 p-3">
								<div className="min-w-0">
									<div className="font-medium text-gray-900 dark:text-white truncate">{p.name || '(unknown)'}</div>
									<div className="text-xs text-gray-500 dark:text-gray-400">
										{p.pct}% • {p.uploadedChunks.length}/{p.totalChunks} chunks
									</div>
								</div>
								<div className="flex items-center gap-2">
									<button
										className="px-3 py-1 text-sm rounded-md bg-primary-600 text-white hover:bg-primary-700"
										onClick={() => handleResumeClick(p)}
									>
										Resume
									</button>
									<button
										className="px-3 py-1 text-sm rounded-md bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600"
										onClick={() => discard(p.fileId)}
									>
										Discard
									</button>
								</div>
							</div>
						))}
					</div>

					{/* single-file picker */}
					<input
						ref={fileInputRef}
						type="file"
						hidden
						onChange={onFilePicked}
					/>
					{/* multi-file picker */}
					<input
						ref={multiInputRef}
						type="file"
						hidden
						multiple
						onChange={onFilesPickedBulk}
					/>
				</CardContent>
			</Card>
		</div>
	);
}