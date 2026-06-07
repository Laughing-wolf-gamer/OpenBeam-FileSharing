import React from 'react';
// import * as Icons from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from './ui/Card';

const CookieCategory = React.memo(function CookieCategory({
	category,
	isEnabled,
	onToggle,
}) {

	return (
		<div id={category._id} className="scroll-mt-8">
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<CardTitle className="flex items-center text-xl">
						{/* 	{
								category.icon ? React.createElement(Icons[category.icon], { className: "h-6 w-6 mr-3 text-primary-600" }) : <Icons.Shield className="h-6 w-6 mr-3 text-primary-600" />
							} */}
							{category.name}
							{category.required && (
								<span className="ml-2 px-2 py-1 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-xs rounded-full">
									Required
								</span>
							)}
						</CardTitle>
						<button
							onClick={() => onToggle(category._id)}
							disabled={category.required}
							className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
								isEnabled ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'
							} ${category.required ? 'opacity-50 cursor-not-allowed' : ''}`}
						>
							<span
								className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
								isEnabled ? 'translate-x-5' : 'translate-x-0'
								}`}
							/>
						</button>
					</div>
				</CardHeader>
				<CardContent>
					<div className="prose prose-gray dark:prose-invert max-w-none">
						<p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
							{category.description}
						</p>
						<div className="space-y-4">
						<h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
							Cookies in this category:
						</h4>
						{category.cookies.map((cookie) => (
							<div key={cookie._id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
								<div className="flex items-start justify-between mb-2">
									<div>
										<h5 className="font-medium text-gray-900 dark:text-white">
											{cookie.name}
										</h5>
										<div className="flex items-center space-x-2 mt-1">
											<span className={`px-2 py-1 rounded-full text-xs font-medium ${
											cookie.type === 'first-party' 
												? 'bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200'
												: 'bg-orange-100 dark:bg-orange-900/20 text-orange-800 dark:text-orange-200'
											}`}>
												{cookie.type === 'first-party' ? 'First-party' : 'Third-party'}
											</span>
												{cookie.provider && (
												<span className="px-2 py-1 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-xs rounded-full">
													{cookie.provider}
												</span>
											)}
										</div>
									</div>
									<span className={`h-2 w-2 rounded-full ${
										isEnabled ? 'bg-success-500' : 'bg-gray-400'
									}`} />
								</div>
								<p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
									{cookie.purpose}
								</p>
								<div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
									<div>
										<span className="font-medium text-gray-500 dark:text-gray-400">Duration:</span>
										<p className="text-gray-700 dark:text-gray-300">{cookie.duration}</p>
									</div>
									<div>
										<span className="font-medium text-gray-500 dark:text-gray-400">Domain:</span>
										<p className="text-gray-700 dark:text-gray-300">{cookie.domain}</p>
									</div>
								</div>
								{cookie.dataCollected.length > 0 && (
									<div className="mt-3">
										<span className="font-medium text-gray-500 dark:text-gray-400 text-xs">Data Collected:</span>
										<div className="flex flex-wrap gap-1 mt-1">
											{cookie.dataCollected.map((data, dataIndex) => (
												<span
													key={dataIndex}
													className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs rounded"
												>
													{data}
												</span>
											))}
										</div>
									</div>
								)}
							</div>
						))}
						</div>
						<div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
							<p className="text-xs text-gray-500 dark:text-gray-400">
								Last updated: {new Date(category.lastUpdated).toLocaleDateString()}
							</p>
						</div>
					</div>
				</CardContent>
			</Card>
		</div>
	);
});

export default CookieCategory;