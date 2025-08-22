import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAdminBlogs, deleteBlog, clearSingleBlog, fetchBlogById } from '../store-slice/blog-slice';
import { AdminBlogEditorOverlay } from '../components/blog/AdminBlogEditorOverlay';

export const AdminBlogsList = () => {
	const dispatch = useDispatch();
	const { blogs: items,singleBlog, isLoading: loading, pagination, error } = useSelector(s=>s.blogs);
	const [editorOpen, setEditorOpen] = useState(false);
	const [editingId, setEditingId] = useState(null);

	useEffect(()=> {
		dispatch(fetchAdminBlogs({page:1,limit:10}));
	}, []);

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
						onClick={()=>dispatch(fetchAdminBlogs({page:1,limit:10}))}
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
										onClick={()=>dispatch(deleteBlog(b._id))}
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
			{
				editorOpen && (
					<AdminBlogEditorOverlay
						blogId={editingId}
						isLoading={loading}
						singleBlog={singleBlog}
						onClose={()=>(setEditorOpen(false),dispatch(clearSingleBlog()))}
						onSaved={()=>(dispatch(fetchAdminBlogs({page:1, limit:10})),dispatch(clearSingleBlog()))}
					/>
				)
			}
		</div>
	);
};