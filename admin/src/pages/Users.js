import React, { useEffect, useState } from 'react';
import { Search, UserPlus, MoreVertical, Edit, Trash2, Ban } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { getDashboardUser } from '../store-slice/dashboard-slice';

export const Users = () => {
	const [searchTerm, setSearchTerm] = useState('');
	const{AllUser} = useSelector(state => state.dashboard);
	const dispatch = useDispatch();
	const [page,setPage] = useState(1);
	const[filteredUsers,setFilteredUsers] = useState([]);
	// Mock data for users
	/* const users = [
		{ 
			id: 1, 
			email: 'john.doe@example.com', 
			name: 'John Doe',
			role: 'Admin',
			filesShared: 24,
			lastLogin: '2025-06-18 09:45 AM',
			status: 'Active',
			createdAt: '2024-01-15'
		},
		{ 
			id: 2, 
			email: 'jane.smith@example.com', 
			name: 'Jane Smith',
			role: 'User',
			filesShared: 18,
			lastLogin: '2025-06-17 03:22 PM',
			status: 'Active',
			createdAt: '2024-02-03'
		},
		{ 
			id: 3, 
			email: 'michael.brown@example.com', 
			name: 'Michael Brown',
			role: 'User',
			filesShared: 7,
			lastLogin: '2025-06-15 11:30 AM',
			status: 'Active',
			createdAt: '2024-03-12'
		},
		{ 
			id: 4, 
			email: 'sarah.wilson@example.com', 
			name: 'Sarah Wilson',
			role: 'User',
			filesShared: 32,
			lastLogin: '2025-06-18 08:15 AM',
			status: 'Active',
			createdAt: '2024-01-28'
		},
		{ 
			id: 5, 
			email: 'david.johnson@example.com', 
			name: 'David Johnson',
			role: 'Admin',
			filesShared: 15,
			lastLogin: '2025-06-16 02:45 PM',
			status: 'Active',
			createdAt: '2024-01-10'
		},
		{ 
		id: 6, 
		email: 'emily.clark@example.com', 
		name: 'Emily Clark',
		role: 'User',
		filesShared: 9,
		lastLogin: '2025-06-10 10:20 AM',
		status: 'Blocked',
		createdAt: '2024-04-05'
		},
	]; */
	const nextPage = () => {
		if (page < AllUser?.pagination?.totalPages) {
			setPage(AllUser?.pagination?.page + 1);
			console.log("page: ",AllUser?.pagination?.page + 1);
		}
	};

	const previousPage = () => {
		if (page > 1) {
			setPage(AllUser?.pagination?.page - 1);
		}
	};

	useEffect(()=>{
		if(AllUser){
			setPage(AllUser?.pagination?.page);
		}
	},[AllUser])
	useEffect(()=>{
		dispatch(getDashboardUser({page,limit:2,keyWord:searchTerm}));
	},[searchTerm,page])
	useEffect(() => {
		if (AllUser) {
			setFilteredUsers(AllUser?.users);
		}
	}, [AllUser, searchTerm]);
	console.log("All User: ",AllUser);
	return (
		<div className="space-y-6">
			<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
				<h1 className="text-2xl font-semibold text-gray-900">User Management</h1>
					<button className="mt-3 sm:mt-0 inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
					<UserPlus className="h-4 w-4 mr-2" />
					Add New User
				</button>
			</div>

			{/* Search */}
			<div className="bg-white shadow rounded-lg p-4">
				<div className="relative max-w-md">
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
				</div>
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
												{user.name.charAt(0).toUpperCase()}
											</div>
											<div className="ml-4">
												<div className="text-sm font-medium text-gray-900">{user.name}</div>
												<div className="text-sm text-gray-500">{user.email}</div>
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
									<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
										{user?.lastLogIn && new Date(user?.lastLogIn).toLocaleString()}
									</td>
									<td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
										<div className="flex space-x-2">
											<button className="text-indigo-600 hover:text-indigo-900">
												<Edit className="h-5 w-5" />
											</button>
											<button className="text-red-600 hover:text-red-900">
												<Ban className="h-5 w-5" />
											</button>
											<button className="text-gray-600 hover:text-gray-900">
												<MoreVertical className="h-5 w-5" />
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
								Showing <span className="font-medium">{AllUser?.users?.length}</span> to <span className="font-medium">{AllUser?.pagination?.limit}</span> of{' '}
								<span className="font-medium">{page}</span> users
							</p>
						</div>
						<div>
							<nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
								<button
									disabled={AllUser?.pagination?.page === 1 || page === 1}
									onClick={previousPage}
									className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50">
									<span className="sr-only">Previous</span>
									<svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
										<path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
									</svg>
								</button>
								<button className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50">
									{AllUser?.pagination?.page}
								</button>
								<button 
								disabled = {AllUser?.pagination?.total === AllUser?.pagination?.page}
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
		</div>
	);
};