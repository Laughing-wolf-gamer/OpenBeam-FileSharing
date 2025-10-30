import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchUploadAttempts, fetchUploadAttemptById, clearAttemptCurrent } from '../store-slice/upload-attempt-slice';
import { Search, RefreshCw, Loader2 } from 'lucide-react';

const formatBytes = (bytes = 0) => {
	if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
	const units = ['B','KB','MB','GB','TB'];
	const i = Math.floor(Math.log(bytes)/Math.log(1024));
	return `${(bytes/Math.pow(1024,i)).toFixed(2)} ${units[i]}`;
};
const formatSec = (s=0)=> {
	const n = Math.max(0, Number(s)||0);
	const h = Math.floor(n/3600), m = Math.floor((n%3600)/60), r = n%60;
	return [h,m,r].map(v=>String(v).padStart(2,'0')).join(':');
};

export default function UploadAttemptsPage() {
	const dispatch = useDispatch();
	const { items, pagination, isLoading, current } = useSelector(s => s.uploadAttempts || {});
	const [page, setPage] = useState(1);
	const [limit, setLimit] = useState(10);
	const [status, setStatus] = useState('');
	const [q, setQ] = useState('');
	const [email, setEmail] = useState('');
	const [from, setFrom] = useState('');
	const [to, setTo] = useState('');

	const reload = () => dispatch(fetchUploadAttempts({ page, limit, status, q, email, from, to }));

	useEffect(() => { reload(); }, [page, limit, status]); // eslint-disable-line

	const openDetails = (id) => dispatch(fetchUploadAttemptById(id));
	const closeDetails = () => dispatch(clearAttemptCurrent());

	const pages = useMemo(() => pagination?.pages || 0, [pagination]);

	return (
		<div className="p-6">
			<div className="flex items-center justify-between mb-4">
				<h1 className="text-2xl font-semibold text-gray-900">Upload Attempts</h1>
				<button
					onClick={reload}
					className="inline-flex items-center px-3 py-2 rounded-md border bg-white hover:bg-gray-50 text-gray-700"
				>
					{isLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
					Refresh
				</button>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4">
				<form className="md:col-span-2 flex items-center border rounded-md px-2">
					<Search className="h-4 w-4 text-gray-500" />
					<input
						value={q} onChange={e=>setQ(e.target.value)}
						onKeyDown={(e)=> e.key==='Enter' && reload()}
						placeholder="Search file name or note..."
						className="w-full p-2 outline-none bg-transparent"
					/>
				</form>
				<input value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="Email filter"
					className="border rounded-md px-3 py-2" />
				<select value={status} onChange={(e)=>setStatus(e.target.value)} className="border rounded-md px-3 py-2">
					<option value="">All status</option>
					<option value="started">Started</option>
					<option value="success">Success</option>
					<option value="failed">Failed</option>
					<option value="canceled">Canceled</option>
				</select>
				<div className="flex gap-2">
					<input type="date" value={from} onChange={(e)=>setFrom(e.target.value)} className="border rounded-md px-2 py-2 w-full"/>
					<input type="date" value={to} onChange={(e)=>setTo(e.target.value)} className="border rounded-md px-2 py-2 w-full"/>
				</div>
				<div className="md:col-span-5 flex gap-2 justify-end">
					<button onClick={()=>{ setQ(''); setEmail(''); setFrom(''); setTo(''); setStatus(''); setPage(1); }}
						className="px-3 py-2 rounded-md border bg-white hover:bg-gray-50">Clear</button>
					<button onClick={()=>{ setPage(1); reload(); }}
						className="px-3 py-2 rounded-md bg-indigo-600 text-white hover:bg-indigo-700">Apply</button>
				</div>
			</div>

			<div className="overflow-x-auto bg-white rounded-lg shadow border">
				<table className="min-w-full">
					<thead className="bg-gray-50">
						<tr className="text-left text-xs font-semibold text-gray-600">
							<th className="px-4 py-3">Started</th>
							<th className="px-4 py-3">User / Guest</th>
							<th className="px-4 py-3">Files</th>
							<th className="px-4 py-3">Total Size</th>
							<th className="px-4 py-3">Progress</th>
							<th className="px-4 py-3">Status</th>
							<th className="px-4 py-3">Ended</th>
							<th className="px-4 py-3">Duration</th>
							<th className="px-4 py-3"></th>
						</tr>
					</thead>
					<tbody className="divide-y">
						{items?.length === 0 && (
							<tr>
								<td colSpan={9} className="px-4 py-6 text-center text-gray-500">
									No attempts found
								</td>
							</tr>
						)}
						{items?.map((row) => (
							<tr key={row._id} className="hover:bg-gray-50">
								<td className="px-4 py-3 text-sm">{row.startedAt ? new Date(row.startedAt).toLocaleString() : '-'}</td>
								<td className="px-4 py-3 text-sm">{row.userId ? `User: ${Object.entries(row.userId).map(([key, value]) => `${key}: ${value}`).join(', ')}` : (row.guestEmail || 'Guest')}</td>
								<td className="px-4 py-3 text-sm">{row.totalFiles ?? row.files?.length ?? 0}</td>
								<td className="px-4 py-3 text-sm">{formatBytes(row.totalBytes)}</td>
								<td className="px-4 py-3 text-sm">{row.progress}%</td>
								<td className="px-4 py-3">
									<span className={`px-2 py-1 rounded-full text-xs font-semibold
										${row.status === 'success' ? 'bg-green-100 text-green-800' :
										row.status === 'failed' ? 'bg-red-100 text-red-800' :
										row.status === 'canceled' ? 'bg-gray-200 text-gray-800' :
										'bg-amber-100 text-amber-800'}`}>
										{row.status}
									</span>
								</td>
								<td className="px-4 py-3 text-sm">{row.endedAt ? new Date(row.endedAt).toLocaleString() : '-'}</td>
								<td className="px-4 py-3 text-sm">{formatSec(row.durationSec)}</td>
								<td className="px-4 py-3 text-right">
									<button onClick={()=>openDetails(row._id)} className="text-indigo-600 hover:text-indigo-800 text-sm">View</button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			{/* Pagination */}
			<div className="flex items-center justify-between mt-4">
				<div className="text-sm text-gray-600">
					Page {pagination?.page} of {pages} · {pagination?.total} total
				</div>
				<div className="flex items-center gap-2">
				<button disabled={page<=1} onClick={()=>setPage(p=>Math.max(1,p-1))}
						className="px-3 py-1 rounded-md border bg-white disabled:opacity-50">Prev</button>
				<select value={limit} onChange={(e)=>{ setLimit(Number(e.target.value)); setPage(1); }}
						className="border rounded-md px-2 py-1">
					{[10,20,50,100].map(n=> <option key={n} value={n}>{n}/page</option>)}
				</select>
				<button disabled={page>=pages} onClick={()=>setPage(p=>Math.min(pages,p+1))}
						className="px-3 py-1 rounded-md border bg-white disabled:opacity-50">Next</button>
				</div>
			</div>

			{/* Details Drawer */}
			{current && (
				<div className="fixed inset-0 z-50">
					<div className="absolute inset-0 bg-black/40" onClick={closeDetails} />
					<div className="absolute right-0 top-0 bottom-0 w-full max-w-lg bg-white shadow-xl overflow-y-auto">
						<div className="p-4 border-b flex items-center justify-between">
						<h2 className="text-lg font-semibold">Attempt Details</h2>
							<button onClick={closeDetails} className="text-gray-500 hover:text-gray-800">Close</button>
						</div>
						<div className="p-4 space-y-3">
							<div className="text-sm"><strong>Status:</strong> {current.status} ({current.progress}%)</div>
							<div className="text-sm"><strong>Started:</strong> {current.startedAt ? new Date(current.startedAt).toLocaleString() : '-'}</div>
							<div className="text-sm"><strong>Ended:</strong> {current.endedAt ? new Date(current.endedAt).toLocaleString() : '-'}</div>
							<div className="text-sm"><strong>Duration:</strong> {formatSec(current.durationSec)}</div>
							<div className="text-sm"><strong>User:</strong> {current.userId || 'Guest'}</div>
							<div className="text-sm"><strong>Guest Email:</strong> {current.guestEmail || '-'}</div>
							<div className="text-sm"><strong>Recipients:</strong> {current.recipientEmails?.join(', ') || '-'}</div>
							<div className="text-sm"><strong>IP:</strong> {current.ipAddress || '-'}</div>
							<div className="text-sm"><strong>User Agent:</strong> {current.userAgent || '-'}</div>
							<div className="text-sm"><strong>Zip Merged:</strong> {current.zipMerged ? 'Yes' : 'No'}</div>
							<div className="text-sm"><strong>Note:</strong> {current.note || '-'}</div>

							<div>
								<h3 className="font-semibold mb-2">Files</h3>
								<div className="border rounded-md overflow-hidden">
								<table className="min-w-full text-sm">
									<thead className="bg-gray-50">
									<tr>
										<th className="px-3 py-2 text-left">Name</th>
										<th className="px-3 py-2 text-left">Size</th>
										<th className="px-3 py-2 text-left">Type</th>
										<th className="px-3 py-2 text-left">Client ID</th>
									</tr>
									</thead>
									<tbody className="divide-y">
									{current.files?.map((f, idx)=>(
										<tr key={idx}>
										<td className="px-3 py-2">{f.name}</td>
										<td className="px-3 py-2">{formatBytes(f.size)}</td>
										<td className="px-3 py-2">{f.type || '-'}</td>
										<td className="px-3 py-2">{f.clientId || '-'}</td>
										</tr>
									))}
									{(!current.files || current.files.length===0) && (
										<tr><td className="px-3 py-3 text-center text-gray-500" colSpan={4}>No files</td></tr>
									)}
									</tbody>
								</table>
								</div>
							</div>

							{current.errorMessage && (
								<div className="text-sm text-red-600"><strong>Error:</strong> {current.errorMessage}</div>
							)}
							{current.shareIds?.length > 0 && (
								<div className="text-sm"><strong>Share Links:</strong> {current.shareIds.join(', ')}</div>
							)}
						</div>
					</div>
				</div>
			)}
		</div>
	);
}