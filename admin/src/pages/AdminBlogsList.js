import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAdminBlogs, deleteBlog, clearSingleBlog, fetchBlogById } from '../store-slice/blog-slice';
import { AdminBlogEditorOverlay } from '../components/blog/AdminBlogEditorOverlay';
import logger from '../utils/logger.utils';

export const AdminBlogsList = () => {
    const dispatch = useDispatch();
    const { blogs: items,singleBlog, isLoading: loading, pagination, error } = useSelector(s=>s.blogs);
    const [editorOpen, setEditorOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);

	// Pagination state
	const [page, setPage] = useState(1);
	const [limit, setLimit] = useState(10);
	const total = pagination?.total || 0;
	const pages = Math.max(1, Math.ceil((total || 0) / (limit || 10)));

    const confirmAndDelete = useCallback(async(id) => {
        if (window.confirm('Are you sure you want to delete this blog? This action cannot be undone.')) {
            try {
                await dispatch(deleteBlog(id)).unwrap();
                
            } catch (error) {
                logger.error('Error deleting blog:', error);
                alert('Failed to delete blog: ' + (error?.message || 'Unknown error'));
            }finally {
				// If last item on page deleted, go back a page
				if (items.length <= 1 && page > 1) {
					setPage(p => Math.max(1, p - 1));
				} else {
					dispatch(fetchAdminBlogs({ page, limit }));
				}
            }
        }
    }, [dispatch, items.length, page, limit]);

	// Load blogs when page/limit change
	useEffect(()=> {
		dispatch(fetchAdminBlogs({ page, limit }));
	}, [dispatch, page, limit]);

    const openNew = () => { setEditingId(null); setEditorOpen(true); };
    const openEdit = (id) => { setEditingId(id); setEditorOpen(true); dispatch(fetchBlogById(id)); };

    return (
        <div className="p-6 relative">
            <div className="flex justify-between mb-6">
                <h1 className="text-2xl font-semibold">Blogs</h1>
                <div className="flex gap-2">
                    <button
                        onClick={openNew}
                        className="px-4 py-2 bg-primary-600 text-white rounded text-sm"
                    >New Blog</button>
                    <button
						onClick={()=>dispatch(fetchAdminBlogs({ page, limit }))}
                        className="px-4 py-2 bg-gray-200 text-gray-800 rounded text-sm"
                    >Refresh</button>
                </div>
            </div>
            {loading && <p>Loading…</p>}
            {error && <p className="text-red-500 text-sm">{String(error)}</p>}
            <div className="overflow-x-auto border rounded">
                <table className="min-w-full text-sm">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="p-2 text-left">Title</th>
                            <th className="p-2">Status</th>
                            <th className="p-2">Category</th>
                            <th className="p-2">Views</th>
                            <th className="p-2">Likes</th>
                            <th className="p-2">Shares</th>
                            <th className="p-2">Read</th>
                            <th className="p-2">Updated</th>
                            <th className="p-2"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map(b=>(
                            <tr key={b._id} className="border-t hover:bg-gray-50">
                                <td className="p-2">{b.title}</td>
                                <td className="p-2 text-center">{b.status}</td>
                                <td className="p-2 text-center">{b.category}</td>
                                <td className="p-2 text-center">{b.views}</td>
                                <td className="p-2 text-center">{b.likes}</td>
                                <td className="p-2 text-center">{b.shares}</td>
                                <td className="p-2 text-center">{b.readTime}m</td>
                                <td className="p-2 text-center">{new Date(b.updatedAt).toLocaleDateString()}</td>
                                <td className="p-2 text-right space-x-2">
                                    <button
                                        onClick={()=>openEdit(b._id)}
                                        className="px-2 py-1 text-xs bg-gray-200 rounded"
                                    >Edit</button>
                                    <button
                                        onClick={()=>confirmAndDelete(b._id)}
                                        className="px-2 py-1 text-xs bg-red-600 text-white rounded"
                                    >Del</button>
                                </td>
                            </tr>
                        ))}
                        {!items.length && !loading && (
                            <tr><td colSpan="9" className="p-4 text-center text-gray-500">No blogs</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

			{/* Pagination controls */}
			<div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
				<div className="text-xs text-gray-600">
					Page {page} of {pages} • Total {total}
				</div>
				<div className="flex items-center gap-2">
					<label className="text-xs text-gray-600">Rows per page</label>
					<select
						value={limit}
						onChange={(e)=>{ setPage(1); setLimit(Number(e.target.value)); }}
						className="px-2 py-1 border rounded text-sm"
					>
						<option value={5}>5</option>
						<option value={10}>10</option>
						<option value={20}>20</option>
						<option value={50}>50</option>
					</select>
					<div className="flex gap-2 ml-3">
						<button
							className="px-3 py-1 border rounded disabled:opacity-50"
							disabled={page <= 1}
							onClick={()=>setPage(p=>Math.max(1, p-1))}
						>
							Prev
						</button>
						<button
							className="px-3 py-1 border rounded disabled:opacity-50"
							disabled={page >= pages}
							onClick={()=>setPage(p=>Math.min(pages, p+1))}
						>
							Next
						</button>
					</div>
				</div>
			</div>
            {
                editorOpen && (
                    <AdminBlogEditorOverlay
                        blogId={editingId}
                        isLoading={loading}
                        singleBlog={singleBlog}
                        onClose={()=>(setEditorOpen(false),dispatch(clearSingleBlog()))}
						onSaved={()=>(dispatch(fetchAdminBlogs({ page, limit })),dispatch(clearSingleBlog()))}
                    />
                )
            }
        </div>
    );
};