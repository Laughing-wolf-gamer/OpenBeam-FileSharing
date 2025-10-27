import { useEffect, useMemo, useState } from "react";
import { Search, Plus, Trash2, Download, Check, X } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import {
	fetchSubscribers,
	createSubscriber as createSubscriberThunk,
	updateSubscriber as updateSubscriberThunk,
	deleteSubscriber as deleteSubscriberThunk,
	exportSubscribers as exportSubscribersThunk,
	setPage as setPageAction,
	setLimit as setLimitAction,
	setSearch as setSearchAction,
	setStatusFilter as setStatusFilterAction,
} from "../store-slice/newsletter-slice";

export default function NewsletterAdmin() {
	const dispatch = useDispatch();

	// Support either reducer key: newsletter or newsLetter
	const {
		items,
		page = 1,
		limit = 20,
		total = 0,
		pages = Math.max(1, Math.ceil((total || 0) / (limit || 20))),
		search = "",
		statusFilter = "",
		loading = false,
		error = null,
		exporting = false,
	} = useSelector((s) => s.newsLetter);

	const [email, setEmail] = useState("");
	const computedPages = useMemo(() => pages || Math.max(1, Math.ceil(total / (limit || 20))), [pages, total, limit]);

	// Load on filter/pagination changes
	useEffect(() => {
		dispatch(fetchSubscribers({ page, limit, search, status: statusFilter }));
	}, [dispatch, page, limit, search, statusFilter]);

	const onAdd = async (e) => {
		e.preventDefault();
		if (!email) return;
		try {
			await dispatch(createSubscriberThunk({ email })).unwrap();
			setEmail("");
			// Reload current page
			dispatch(fetchSubscribers({ page: 1, limit, search, status: statusFilter }));
			dispatch(setPageAction(1));
		} catch (e2) {
			alert(e2?.message || "Failed to add subscriber");
		}
	};

	const toggleSub = async (row) => {
		try {
			await dispatch(updateSubscriberThunk({ id: row._id, payload: { unsubscribed: !row.unsubscribed } })).unwrap();
			dispatch(fetchSubscribers({ page, limit, search, status: statusFilter }));
		} catch (e) {
			alert(e?.message || "Failed to update subscriber");
		}
	};

	const remove = async (id) => {
		if (!window.confirm("Delete this subscriber?")) return;
		try {
			await dispatch(deleteSubscriberThunk(id)).unwrap();
			dispatch(fetchSubscribers({ page, limit, search, status: statusFilter }));
		} catch (e) {
			alert(e?.message || "Failed to delete subscriber");
		}
	};

	const onExport = async () => {
		try {
			const blob = await dispatch(exportSubscribersThunk({ search, status: statusFilter })).unwrap();
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = "newsletter-subscribers.csv";
			a.click();
			URL.revokeObjectURL(url);
		} catch (e) {
			alert(e?.message || "Failed to export CSV");
		}
	};

	return (
		<div className="min-h-screen bg-gray-50 p-4 sm:p-6">
			<div className="max-w-6xl mx-auto">
				<h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-4">Newsletter Subscribers</h1>

				{error && (
					<div className="mb-3 text-sm text-red-600 dark:text-red-400">
						{String(error)}
					</div>
				)}

				{/* Toolbar */}
				<div className="flex flex-col sm:flex-row gap-2 sm:items-center mb-4">
					<div className="relative flex-1">
						<Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
						<input
							value={search}
							onChange={(e) => dispatch(setSearchAction(e.target.value))}
							placeholder="Search email…"
							className="w-full pl-9 pr-3 py-2 rounded-md border border-gray-300 dark:border-gray-700"
						/>
					</div>
					<select
						value={statusFilter}
						onChange={(e) => dispatch(setStatusFilterAction(e.target.value))}
						className="px-3 py-2 rounded-md border border-gray-300 dark:border-gray-700"
					>
						<option value="">All</option>
						<option value="subscribed">Subscribed</option>
						<option value="unsubscribed">Unsubscribed</option>
					</select>
					<button
						onClick={onExport}
						disabled={exporting}
						className="inline-flex items-center gap-2 rounded bg-primary-600 text-white px-3 py-2 hover:bg-primary-700 disabled:opacity-60"
					>
						<Download className="h-4 w-4" /> {exporting ? "Exporting…" : "Export CSV"}
					</button>
				</div>

				{/* Add form */}
				<form onSubmit={onAdd} className="rounded-lg border border-gray-200 bg-white p-4 mb-6 flex flex-col sm:flex-row gap-2">
					<input
						type="email"
						value={email}
						onChange={(e)=>setEmail(e.target.value)}
						placeholder="Add email"
						className="flex-1 rounded-md border border-gray-300 px-3 py-2"
						required
					/>
					<button type="submit" className="inline-flex items-center gap-2 rounded bg-primary-600 text-white px-4 py-2 hover:bg-primary-700">
						<Plus className="h-4 w-4" /> Add
					</button>
				</form>

				{/* Table */}
				<div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
					<table className="min-w-full text-sm">
						<thead className="bg-gray-50 text-gray-600 ">
							<tr>
								<th className="text-left p-3">Email</th>
								<th className="text-left p-3">Status</th>
								<th className="text-left p-3">Joined</th>
								<th className="text-right p-3">Actions</th>
							</tr>
						</thead>
						<tbody>
							{loading ? (
								<tr><td className="p-4" colSpan={4}>Loading…</td></tr>
							) : items.length === 0 ? (
								<tr><td className="p-4" colSpan={4}>No subscribers found.</td></tr>
							) : items.map((r) => (
								<tr key={r._id} className="border-t border-gray-100">
									<td className="p-3 text-gray-900 ">{r.email}</td>
									<td className="p-3">
										{r.unsubscribed ? (
											<span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700"><X className="h-3 w-3" /> Unsubscribed</span>
										) : (
											<span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-green-100 text-green-700"><Check className="h-3 w-3" /> Subscribed</span>
										)}
									</td>
									<td className="p-3">{new Date(r.createdAt).toLocaleString()}</td>
									<td className="p-3">
										<div className="flex justify-end gap-2">
											<button
												className="px-3 py-1 rounded border dark:border-gray-700"
												onClick={() => toggleSub(r)}
												title={r.unsubscribed ? "Mark as subscribed" : "Mark as unsubscribed"}
											>
												{r.unsubscribed ? "Resubscribe" : "Unsubscribe"}
											</button>
											<button
												className="inline-flex items-center gap-1 px-2 py-1 rounded border border-red-300 text-red-600"
												onClick={() => remove(r._id)}
											>
												<Trash2 className="h-4 w-4" /> Delete
											</button>
										</div>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>

				{/* Pagination */}
				<div className="flex items-center justify-between mt-4">
				<div className="text-xs text-gray-500">Page {page} of {computedPages} • Total {total}</div>
					<div className="flex gap-2">
						<button
							disabled={page <= 1}
							className="px-3 py-1 rounded border disabled:opacity-50"
							onClick={() => dispatch(setPageAction(Math.max(1, page - 1)))}
						>
							Prev
						</button>
						<button
							disabled={page >= computedPages}
							className="px-3 py-1 rounded border disabled:opacity-50"
							onClick={() => dispatch(setPageAction(Math.min(computedPages, page + 1)))}
						>
							Next
						</button>
					</div>
				</div>
			</div>
		</div>
	);
}