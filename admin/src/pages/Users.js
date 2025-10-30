import React, { useEffect, useRef, useState } from 'react';
import { Search, UserPlus, MoreVertical, Edit, Trash2, Ban, RefreshCw, Loader2 } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { banUserById, clearSingleUser, deleteUserById, getDashboardUser, getSingleUser, trySendMail } from '../store-slice/dashboard-slice';
import { getInitials, getTimeAgo, paginationOptions } from '../config';
import { useSearchParams } from 'react-router-dom';
import logger from '../utils/logger.utils';

export const Users = () => {
	const [searchTerm, setSearchTerm] = useState('');
	const{isLoading,AllUser,pagination,singleUser} = useSelector(state => state.dashboard);
	const dispatch = useDispatch();
	const [page,setPage] = useState(pagination?.page || 1);
	const [limit,setLimit] = useState(10);

	const[filteredUsers,setFilteredUsers] = useState([]);
	const [searchParams, setSearchParams] = useSearchParams();
	const lastFetchRef = useRef('');
	const [isOpen, setIsOpen] = useState(false);
	const [warningOpen, setWarningOpen] = useState(false);
	const [warningType, setWarningType] = useState('');
	const [targetUserId, setTargetUserId] = useState(null);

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
	const handleToggleFilterParam = (key, value) => {
		const currentValue = searchParams.get(key);
		const newParams = new URLSearchParams(searchParams.toString());

		if (!value || value === '' || value === 'all') {
			if (currentValue) {
				newParams.delete(key);
			}
		} else if (currentValue !== value) {
			newParams.set(key, value);
		}
		setSearchParams(newParams, { replace: true });
	};
	const handleFindKeyword = (e) => {
        e.preventDefault();
        handleToggleFilterParam('keyword', searchTerm.trim());
    }
	useEffect(()=>{
		if(pagination){
			setPage(pagination?.page);
			setLimit(pagination?.limit);
		}
	},[pagination])
	useEffect(()=>{
		const keyword = searchParams.get('keyword') || undefined;
		const fetchKey = JSON.stringify({ page, limit, keyword });
		if (fetchKey === lastFetchRef.current) return; // prevent identical repeat
		lastFetchRef.current = fetchKey;

		dispatch(getDashboardUser({page,limit}));
	},[page,limit,searchParams,dispatch])
	useEffect(() => {
		if (pagination) {
			setFilteredUsers(AllUser);
		}
	}, [AllUser, searchTerm]);
	const openModal = (user) => {
		setIsOpen(true);
		dispatch(getSingleUser(user._id));
	};

	const closeModal = () => {
		setIsOpen(false);
		dispatch(clearSingleUser());
	};
	const handleBan = (id) => {
		setWarningType('ban');
		setTargetUserId(id);
		setWarningOpen(true);
	};
	const handleDelete = (id) => {
		setWarningType('delete');
		setTargetUserId(id);
		setWarningOpen(true);
	};

	const confirmWarning = () => {
		if (warningType === 'ban') {
			dispatch(banUserById(targetUserId));
		} else if (warningType === 'delete') {
			dispatch(deleteUserById(targetUserId));
		}
		setWarningOpen(false);
		setTargetUserId(null);
		setWarningType('');
	};

	const cancelWarning = () => {
		setWarningOpen(false);
		setTargetUserId(null);
		setWarningType('');
	};
	return (
		<div className="space-y-6">
			<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
				<h1 className="text-2xl font-semibold text-gray-900">User Management</h1>
				<div className="flex items-center gap-4 flex-wrap">
					<label className="text-sm text-gray-600 flex items-center gap-2">
						Per Page:
						<select
							value={limit}
							onChange={(e)=>{ setPage(1); setLimit(Number(e.target.value)); }}
							className="border rounded px-2 py-1 text-sm"
						>
							{paginationOptions.map(n => <option defaultValue={limit} key={n.label} value={n.value}>{n.label}</option>)}
						</select>
					</label>
					<button className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
						<UserPlus className="h-4 w-4 mr-2" />
						Add New User
					</button>
					<button onClick={()=>dispatch(getDashboardUser({page,limit}))} className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
						{isLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
						Refresh
					</button>
				</div>
			</div>

			{/* Search */}
			<div className="bg-white shadow rounded-lg p-4">
				<form onSubmit={handleFindKeyword} className="relative max-w-md">
					<div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
						<Search className="h-5 w-5 text-gray-400" />
					</div>
					<input
						type="text"
						value={searchTerm}
						onChange={(e) => setSearchTerm(e.target.value)}
						className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
						placeholder="Search users by name or email"
					/>
				</form>
			</div>

			{/* Users Table */}
			<div className="bg-white shadow overflow-hidden rounded-lg">
				<div className="overflow-x-auto">
					<table className="min-w-full divide-y divide-gray-200">
						<thead className="bg-gray-50">
							<tr>
								<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
									User
								</th>
								<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
									Role
								</th>
								<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
									Files Shared
								</th>
								<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
									Total Uploads
								</th>
								<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
									Status
								</th>
								<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
									Last Login
								</th>
								<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
									Actions
								</th>
							</tr>
						</thead>
						<tbody className="bg-white divide-y divide-gray-200">
							{filteredUsers && filteredUsers.length > 0 && filteredUsers.map((user) => (
								<tr key={user._id} className="hover:bg-gray-50">
									<td className="px-6 py-4 whitespace-nowrap">
										<div className="flex items-center">
											<div className="flex-shrink-0 h-10 w-10 rounded-full bg-indigo-600 flex items-center justify-center text-white">
												{getInitials(user.name)}
											</div>
											<div className="ml-4">
												<div className="text-sm font-medium text-gray-900">{user.name}</div>
												<div className="text-sm text-gray-500">{user.email}</div>
												<p className="text-[10px] text-gray-500">
													joined {getTimeAgo(user.createdAt)}
												</p>
											</div>
										</div>
									</td>
									<td className="px-6 py-4 whitespace-nowrap">
										<span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
											user.role === 'Admin' 
												? 'bg-purple-100 text-purple-800' 
												: 'bg-blue-100 text-blue-800'
											}`}>
											{user?.role}
										</span>
									</td>
									<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
										{user?.totalFileShares}
									</td>
									<td className="px-6 py-4 whitespace-nowrap">
										<span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full`}>
											{user?.totalUploads}
										</span>
									</td>
									<td className="px-6 py-4 whitespace-nowrap">
										<span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${user?.isBanned ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
											{user?.isBanned ? "Banned" : "Active"}
										</span>
									</td>
									<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
										{user?.lastLogIn && new Date(user?.lastLogIn).toLocaleString()}
									</td>
									<td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
										<div className="flex space-x-2">
											<button onClick={() => openModal(user)} className="text-indigo-600 hover:text-indigo-900">
												<Edit className="h-5 w-5" />
											</button>
											<button
												onClick={() => handleBan(user._id)}
												className="text-red-600 hover:text-red-900">
												<Ban className="h-5 w-5" />
											</button>
											<button 
												onClick={() => handleDelete(user._id)}
												className="text-gray-600 hover:text-gray-900">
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
								Page <span className="font-medium">{pagination?.page || page}</span> of <span className="font-medium">{pagination?.totalPages || 1}</span> — Showing <span className="font-medium">{AllUser?.length || 0}</span> / <span className="font-medium">{pagination?.total}</span>
							</p>
						</div>
						<div>
							<nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
								<button
									disabled={pagination?.page === 1 || page === 1}
									onClick={previousPage}
									className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50">
									<span className="sr-only">Previous</span>
									<svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
										<path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
									</svg>
								</button>
								<button className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50">
									{pagination?.page}
								</button>
								<button
									disabled={pagination?.total === pagination?.page}
									onClick={nextPage}
									className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50">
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

			{/* User Details Overlay */}
			{singleUser && isOpen && (
				<UserDetailsOverlay user={singleUser} open={isOpen} onClose={closeModal} />
			)}
			<WarningModal
				open={warningOpen}
				title={warningType === 'ban' ? 'Ban User' : 'Delete User'}
				message={warningType === 'ban' ? 'Are you sure you want to ban this user? This action can be reverted.' : 'Are you sure you want to delete this user? This action is permanent.'}
				confirmText={warningType === 'ban' ? 'Ban' : 'Delete'}
				cancelText="Cancel"
				onConfirm={confirmWarning}
				onCancel={cancelWarning}
			/>
		</div>
	);
};

function UserDetailsOverlay({ user, open, onClose }) {
	const dispatch = useDispatch();
    const [showEmailModal, setShowEmailModal] = useState(false);
    const [emailType, setEmailType] = useState('Promotion');
    const [sending, setSending] = useState(false);
	
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const bodyRef = useRef(null);

    const handleBodyChange = (e) => {
        setBody(e.target.innerHTML);
    };

    useEffect(() => {
        if (showEmailModal && bodyRef.current) {
            bodyRef.current.innerText = body;
        }
    }, [showEmailModal]);

    const handleSendEmail = async () => {
        setSending(true);
        try {
            // await sendEmailAPI({ to: user.email, subject, body, type: emailType });
			dispatch(trySendMail({ to: user.email, subject, body, type: emailType }));
            alert(`Email sent to ${user.email}\nType: ${emailType}\nSubject: ${subject}`);
            setShowEmailModal(false);
            setSubject('');
            setBody('');
        } catch (e) {
            alert('Failed to send email');
        } finally {
            setSending(false);
        }
    };

    return (
        <>
            <div className="fixed inset-0 z-50 flex items-center justify-center">
                <div className="fixed inset-0 bg-black bg-opacity-40" onClick={onClose}></div>
                <div className="bg-white rounded-lg shadow-2xl p-8 max-w-lg w-full relative z-10 animate-fade-in max-h-screen overflow-y-auto">
                    <button onClick={onClose} className="absolute top-3 right-3 text-gray-500 hover:text-gray-700 text-xl font-bold">×</button>
					<button onClick={() => setShowEmailModal(true)} className=" absolute top-10 right-3 px-4 py-2 bg-primary-600 text-white rounded">Send Email</button>
                    <h2 className="text-2xl font-bold mb-4 text-indigo-700">User Details</h2>
                    <div className="space-y-3">
                        <div><strong>Name:</strong> {user.name}</div>
                        <div><strong>Email:</strong> {user.email}</div>
                        <div><strong>Role:</strong> {user.role}</div>
                        <div><strong>Location:</strong> {user.location || '-'}</div>
                        <div><strong>Description:</strong> {user.description || '-'}</div>
                        <div><strong>Current Uploaded Size:</strong> {user.currentUploadedSize}</div>
                        <div><strong>Max Upload Size:</strong> {user.maxUploadSize}</div>
                        <div><strong>Blocked:</strong> {user.blocked ? 'Yes' : 'No'}</div>
                        <div><strong>Last Login:</strong> {user.lastLogIn ? new Date(user.lastLogIn).toLocaleString() : '-'}</div>
                        <div><strong>Total File Shares:</strong> {user.totalFileShares}</div>
                        <div><strong>Total Uploads:</strong> {user.totalUploads}</div>
                        <div><strong>Auth Type:</strong> {user.authType}</div>
                        <div><strong>Provider:</strong> {user.provider}</div>
                        <div><strong>Notifications:</strong>
                            <ul className="list-disc ml-6">
                                {user.notifications && user.notifications.length > 0 ? user.notifications.map((n, i) => (
                                    <li key={i} className={n.seen ? 'text-green-600' : 'text-gray-700'}>{n.message} <span className="text-xs">({n.type})</span> {n.seen ? '✓' : ''}</li>
                                )) : <li>None</li>}
                            </ul>
                        </div>
                        <div><strong>Privacy:</strong>
                            <ul className="list-disc ml-6">
                                <li>Public: {user.privacy?.isPublic ? 'Yes' : 'No'}</li>
                                <li>Shared: {user.privacy?.isShared ? 'Yes' : 'No'}</li>
                                <li>Show Activity: {user.privacy?.showActivity ? 'Yes' : 'No'}</li>
                            </ul>
                        </div>
                        <div><strong>File Settings:</strong>
                            <ul className="list-disc ml-6">
                                <li>Default Expires Time: {user.fileSettings?.defaultExpiresTime}</li>
                                <li>Auto Encrypt: {user.fileSettings?.autoEncrypt ? 'Yes' : 'No'}</li>
                                <li>Enable Compression: {user.fileSettings?.enableCompression ? 'Yes' : 'No'}</li>
                            </ul>
                        </div>
                    </div>
                    
                </div>
            </div>
            {showEmailModal && (
                <div className="fixed inset-0 z-[1000] flex items-center justify-center">
                    <div className="fixed inset-0 bg-black bg-opacity-50" onClick={() => setShowEmailModal(false)}></div>
                    <div className="bg-white rounded-lg shadow-2xl p-6 max-w-md w-full relative max-h-[90%] overflow-y-auto">
                        <h3 className="text-lg font-bold mb-4">Send Email to {user.email}</h3>
                        <div className="mb-2">
                            <label className="block text-sm font-medium mb-1">Type</label>
                            <select value={emailType} onChange={e => setEmailType(e.target.value)} className="border rounded px-2 py-1 w-full">
                                <option value="Promotion">Promotion</option>
                                <option value="Notification">Notification</option>
                                <option value="Alert">Alert</option>
                                <option value="Custom">Custom</option>
                            </select>
                        </div>
                        <div className="mb-2">
                            <label className="block text-sm font-medium mb-1">Subject</label>
                            <input value={subject} onChange={e => setSubject(e.target.value)} className="border rounded px-2 py-1 w-full" placeholder="Email subject" />
                        </div>
                        <div className="mb-2">
                            <label className="block text-sm font-medium mb-1">Body</label>
                            <div className="text-xs text-gray-500 mb-1">You can paste external links. They will be clickable in the email.</div>
                            <div
                                className="border rounded px-2 py-1 w-full min-h-[120px] bg-white"
                                contentEditable
                                suppressContentEditableWarning
                                ref={bodyRef}
                                onInput={handleBodyChange}
                                style={{ minHeight: '120px', outline: 'none' }}
                            />
                        </div>
                        <div className="flex gap-2 mt-4">
                            <button onClick={handleSendEmail} disabled={sending} className="px-4 py-2 bg-indigo-600 text-white rounded">{sending ? 'Sending...' : 'Send'}</button>
                            <button onClick={() => setShowEmailModal(false)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded">Cancel</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

// WarningModal HOC
export function WarningModal({ open, title, message, confirmText = "Confirm", cancelText = "Cancel", onConfirm, onCancel, children }) {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center">
            <div className="fixed inset-0 bg-black bg-opacity-60" onClick={onCancel}></div>
            <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full relative z-10 animate-fade-in">
                <h2 className="text-xl font-bold mb-2 text-red-700">{title}</h2>
                <div className="mb-4 text-gray-700">{message}</div>
                {children}
                <div className="flex gap-2 mt-4">
                    <button onClick={onConfirm} className="px-4 py-2 bg-red-600 text-white rounded">{confirmText}</button>
                    <button onClick={onCancel} className="px-4 py-2 bg-gray-200 text-gray-800 rounded">{cancelText}</button>
                </div>
            </div>
        </div>
    );
}