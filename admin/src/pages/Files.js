import React, { useEffect, useState } from 'react';
import { 
	FileUp, 
	Search, 
	Filter, 
	Download, 
	Trash2, 
	Eye, 
	Share2, 
	Lock, 
	Clock,
	RefreshCw,
	Loader2,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { clearError, clearMessage, deleteFile, fetchAllFilesByQuery } from '../store-slice/files-slice';
import { formatBytes, paginationOptions } from '../config';
import { useToast } from '../context/ToastContext';

export const Files = () => {
	const{toast} = useToast();
	const [searchTerm, setSearchTerm] = useState('');
	const [selectedFile, setSelectedFile] = useState(null);
	const[filteredFiles,setFilteredFiles] = useState([]);
	const dispatch = useDispatch();
	const{
		isLoading,
		files,
		pagination,
		error,
		message,
	} = useSelector(state => state.files);
	const [page,setPage] = useState(1);
	const [limit,setLimit] = useState(10);


	const handleDeleteFile = async (id)=>{
		try {
			await dispatch(deleteFile(id)).unwrap()
		} catch (error) {
			toast('error',error.message)
		}finally{
			refershAllUploads?.();
		}
	}
	const nextPage = () => {
		if (page < pagination?.totalPages) {
			setPage(pagination?.page + 1);
		}
	};

	const previousPage = () => {
		if (page > 1) {
			setPage(pagination?.page - 1);
		}
	};
	const refershAllUploads = () => {
		dispatch(fetchAllFilesByQuery({ page, limit, keyWord:searchTerm }));
	};

	useEffect(() => {
		refershAllUploads?.();
	}, [page,searchTerm,limit]);

	useEffect(()=>{
		if(pagination){
			setPage(pagination.page);
		}
	},[pagination])
	useEffect(() => {
		if (files) {
			setFilteredFiles(files);
		}
	}, [files, searchTerm]);

	useEffect(()=>{
		if(error){
			toast('error',error)
			const timer = setTimeout(() => {
				dispatch(clearError());
			}, 3000);
			return ()=> clearTimeout(timer);
		}
	},[error])
	useEffect(()=>{
		if(message){
			toast('success',message)
			const timer = setTimeout(() => {
				dispatch(clearMessage());
			}, 3000);
			return ()=> clearTimeout(timer);
		}
	},[message])

	const getTimeAgo = (date) => {
		const now = new Date();
		const created = new Date(date);
		const diffMs = now - created;
		const diffMins = Math.floor(diffMs / (1000 * 60));
		if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
		const diffHours = Math.floor(diffMins / 60);
		if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
		const diffDays = Math.floor(diffHours / 24);
		return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
	};

	return (
		<div className="space-y-6">
			<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
				<h1 className="text-2xl font-semibold text-gray-900">Files Management</h1>
				<div className="flex items-center gap-3 flex-wrap">
					<label className="text-sm text-gray-600 flex items-center gap-2">Per Page:
						<select value={limit} onChange={(e)=>{ setPage(1); setLimit(Number(e.target.value)); }} className="border rounded px-2 py-1 text-sm">
							{paginationOptions.map(n=> <option key={n.label} value={n.value}>{n.label}</option>)}
						</select>
					</label>
					<button className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
						<FileUp className="h-4 w-4 mr-2" />
						Upload New File
					</button>
					<button onClick={refershAllUploads} className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
						{isLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
						Refresh
					</button>
				</div>
			</div>

			{/* Search and Filter */}
			<div className="bg-white shadow rounded-lg p-4">
				<div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
					<form className="relative flex-grow">
						<div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
							<Search className="h-5 w-5 text-gray-400" />
						</div>
						<input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                            placeholder="Search files by filename or owner"
						/>
					</form>
					<div>
						<button className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                            <Filter className="h-4 w-4 mr-2" />
                            Filters
						</button>
					</div>
				</div>
			</div>

			{/* Files Table */}
			<div className="bg-white shadow overflow-hidden rounded-lg">
				<div className="overflow-x-auto">
					<table className="min-w-full divide-y divide-gray-200">
						<thead className="bg-gray-50">
						<tr>
							<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
							    File Name
							</th>
							<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
							    Owner
							</th>
							<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
							    Uploaded By
							</th>
							<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
							    Size
							</th>
							<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
							    Shared To
							</th>
							<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
							    Status
							</th>
							<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
							    Expiry
							</th>
							<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
							    Actions
							</th>
						</tr>
						</thead>
						<tbody className="bg-white divide-y divide-gray-200">
							{filteredFiles && filteredFiles.length > 0 && filteredFiles.map((file) => (
								<tr 
									key={file._id} 
									className={`hover:bg-gray-50 ${selectedFile === file._id ? 'bg-indigo-50' : ''}`}
									onClick={() => setSelectedFile(file.id === selectedFile ? null : file._id)}
								>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                                                <FileUp className="h-5 w-5" />
                                            </div>
                                            <div className="ml-4">
                                                <div className="text-sm font-medium text-gray-900">{file?.filename}</div>
                                                <div className="text-sm text-gray-500">
                                                    Uploaded on {new Date(file.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                                                    <span className="ml-2 text-xs text-gray-400">({getTimeAgo(file.createdAt)})</span>
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {file?.userId?.email}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {file?.uploadedBy}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {formatBytes(file?.size)}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex flex-col">
                                            <span className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full text-xs inline-flex items-center">
                                                {file?.sharedTo?.length} recipients
                                            </span>
                                            {selectedFile === file._id && (
                                                <div className="mt-2 text-xs text-gray-500">
                                                    {file?.sharedTo?.map((email, idx) => (
                                                        <div key={idx}>{email}</div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                            file.status === 'Active' 
                                                ? 'bg-green-100 text-green-800' 
                                                : 'bg-red-100 text-red-800'
                                            }`}>
                                            {file?.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        <div className="flex items-center">
                                            <Clock className="h-4 w-4 mr-1 text-gray-400" />
                                            {file?.expiresAt && new Date(file.expiresAt).toLocaleString()}
                                            {file?.encrypted && (
                                                <Lock className="h-4 w-4 ml-2 text-amber-500\" title="Password Protected" />
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        <div className="flex space-x-2">
                                            {/* <button className="text-indigo-600 hover:text-indigo-900">
                                                <Eye className="h-5 w-5" />
                                            </button>
                                            <button className="text-green-600 hover:text-green-900">
                                                <Share2 className="h-5 w-5" />
                                            </button> */}
                                            {/* <button className="text-blue-600 hover:text-blue-900">
                                                <Download className="h-5 w-5" />
                                            </button> */}
                                            <button
												onClick={() => handleDeleteFile(file._id)} 
												className="text-red-600 hover:text-red-900">
                                                <Trash2 className="h-5 w-5" />
                                            </button>
                                        </div>
                                    </td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				
				{/* Pagination */}
				<div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
					<div className="flex-1 flex justify-between sm:hidden">
						<button className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">
							Previous
						</button>
						<button className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">
							Next
						</button>
					</div>
					<div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
						<div>
							<p className="text-sm text-gray-700">
								Page <span className="font-medium">{pagination?.page || page}</span> of <span className="font-medium">{pagination?.totalPages || 1}</span> — Showing <span className="font-medium">{files?.length || 0}</span> / <span className="font-medium">{pagination?.totalFiles || (files?.length || 0)}</span>
							</p>
						</div>
						<div>
							<nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
								<button 
								disabled={page === 1}
								onClick={previousPage} className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50">
									<span className="sr-only">Previous</span>
									<svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
										<path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
									</svg>
								</button>
								<button className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50">
									{page}
								</button>
								<button 
								disabled={page === pagination?.totalPages}
								onClick={nextPage} className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50">
									<span className="sr-only">Next</span>
									<svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
										<path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
									</svg>
								</button>
							</nav>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};