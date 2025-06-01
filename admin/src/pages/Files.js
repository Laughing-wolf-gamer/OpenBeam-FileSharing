import React, { useState } from 'react';
import { 
  FileUp, 
  Search, 
  Filter, 
  Download, 
  Trash2, 
  Eye, 
  Share2, 
  Lock, 
  Clock 
} from 'lucide-react';

export const Files = () => {
	const [searchTerm, setSearchTerm] = useState('');
	const [selectedFile, setSelectedFile] = useState(null);
	
	// Mock data for files
	const files = [
		{ 
			id: 1, 
			name: 'Q4 Financial Report.pdf', 
			size: '4.2 MB', 
			owner: 'finance@example.com', 
			sharedTo: ['ceo@example.com', 'board@example.com'], 
			status: 'Active', 
			expiry: '2025-12-31', 
			passwordProtected: true,
			downloads: 8,
			createdAt: '2025-06-15'
		},
		{ 
			id: 2, 
			name: 'Product Roadmap 2025.pptx', 
			size: '8.7 MB', 
			owner: 'product@example.com', 
			sharedTo: ['team@example.com', 'stakeholders@example.com'], 
			status: 'Active', 
			expiry: '2025-09-15', 
			passwordProtected: false,
			downloads: 24,
			createdAt: '2025-05-20'
		},
		{ 
			id: 3, 
			name: 'Marketing Campaign Assets.zip', 
			size: '24.1 MB', 
			owner: 'marketing@example.com', 
			sharedTo: ['agency@example.com', 'design@example.com'], 
			status: 'Active', 
			expiry: '2025-08-01', 
			passwordProtected: true,
			downloads: 15,
			createdAt: '2025-06-01'
		},
		{ 
			id: 4, 
			name: 'User Research Results.xlsx', 
			size: '1.8 MB', 
			owner: 'research@example.com', 
			sharedTo: ['product@example.com'], 
			status: 'Expired', 
			expiry: '2025-05-30', 
			passwordProtected: false,
			downloads: 7,
			createdAt: '2025-04-15'
		},
		{ 
			id: 5, 
			name: 'Company Logo Redesign.ai', 
			size: '12.3 MB', 
			owner: 'design@example.com', 
			sharedTo: ['marketing@example.com', 'ceo@example.com'], 
			status: 'Active', 
			expiry: '2025-12-31', 
			passwordProtected: false,
			downloads: 12,
			createdAt: '2025-05-10'
		},
		{ 
			id: 6, 
			name: 'Employee Handbook 2025.docx', 
			size: '3.5 MB', 
			owner: 'hr@example.com', 
			sharedTo: ['all-staff@example.com'], 
			status: 'Active', 
			expiry: '2025-12-31', 
			passwordProtected: false,
			downloads: 156,
			createdAt: '2025-01-15'
		},
		{ 
			id: 7, 
			name: 'Sales Presentation Q2.pptx', 
			size: '6.8 MB', 
			owner: 'sales@example.com', 
			sharedTo: ['clients@example.com', 'partners@example.com'], 
			status: 'Active', 
			expiry: '2025-07-15', 
			passwordProtected: true,
			downloads: 34,
			createdAt: '2025-04-01'
		},
	];

	const filteredFiles = files.filter(file => 
		file.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
		file.owner.toLowerCase().includes(searchTerm.toLowerCase())
	);

	return (
		<div className="space-y-6">
		<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
			<h1 className="text-2xl font-semibold text-gray-900">Files Management</h1>
			<button className="mt-3 sm:mt-0 inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
			<FileUp className="h-4 w-4 mr-2" />
			Upload New File
			</button>
		</div>

		{/* Search and Filter */}
		<div className="bg-white shadow rounded-lg p-4">
			<div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
			<div className="relative flex-grow">
				<div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
				<Search className="h-5 w-5 text-gray-400" />
				</div>
				<input
				type="text"
				value={searchTerm}
				onChange={(e) => setSearchTerm(e.target.value)}
				className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
				placeholder="Search files by name or owner"
				/>
			</div>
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
				{filteredFiles.map((file) => (
					<tr 
					key={file.id} 
					className={`hover:bg-gray-50 ${selectedFile === file.id ? 'bg-indigo-50' : ''}`}
					onClick={() => setSelectedFile(file.id === selectedFile ? null : file.id)}
					>
					<td className="px-6 py-4 whitespace-nowrap">
						<div className="flex items-center">
						<div className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
							<FileUp className="h-5 w-5" />
						</div>
						<div className="ml-4">
							<div className="text-sm font-medium text-gray-900">{file.name}</div>
							<div className="text-sm text-gray-500">Uploaded on {file.createdAt}</div>
						</div>
						</div>
					</td>
					<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
						{file.owner}
					</td>
					<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
						{file.size}
					</td>
					<td className="px-6 py-4 whitespace-nowrap">
						<div className="flex flex-col">
						<span className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full text-xs inline-flex items-center">
							{file.sharedTo.length} recipients
						</span>
						{selectedFile === file.id && (
							<div className="mt-2 text-xs text-gray-500">
							{file.sharedTo.map((email, idx) => (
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
						{file.status}
						</span>
					</td>
					<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
						<div className="flex items-center">
						<Clock className="h-4 w-4 mr-1 text-gray-400" />
						{file.expiry}
						{file.passwordProtected && (
							<Lock className="h-4 w-4 ml-2 text-amber-500\" title="Password Protected" />
						)}
						</div>
					</td>
					<td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
						<div className="flex space-x-2">
						<button className="text-indigo-600 hover:text-indigo-900">
							<Eye className="h-5 w-5" />
						</button>
						<button className="text-green-600 hover:text-green-900">
							<Share2 className="h-5 w-5" />
						</button>
						<button className="text-blue-600 hover:text-blue-900">
							<Download className="h-5 w-5" />
						</button>
						<button className="text-red-600 hover:text-red-900">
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
					Showing <span className="font-medium">1</span> to <span className="font-medium">7</span> of{' '}
					<span className="font-medium">7</span> results
				</p>
				</div>
				<div>
				<nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
					<button className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50">
					<span className="sr-only">Previous</span>
					<svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
						<path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
					</svg>
					</button>
					<button className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50">
					1
					</button>
					<button className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50">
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