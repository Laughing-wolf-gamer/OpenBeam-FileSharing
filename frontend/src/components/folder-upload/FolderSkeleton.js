import React from "react";

const FolderSkeleton = React.memo(() => {
	return (
		<div className="mt-6 space-y-4">
			{Array.from({ length: 2 }).map((_, folderIndex) => (
				<div
					key={folderIndex}
					className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm p-4 animate-pulse"
				>
					{/* Folder Header */}
					<div className="flex items-center justify-between mb-4">
						<div className="flex items-center space-x-3">
							<div className="h-8 w-8 rounded-lg bg-gray-200 dark:bg-gray-800" />

							<div className="space-y-2">
								<div className="h-4 w-40 bg-gray-200 dark:bg-gray-800 rounded" />
								<div className="h-3 w-24 bg-gray-200 dark:bg-gray-800 rounded" />
							</div>
						</div>

						<div className="h-6 w-6 bg-gray-200 dark:bg-gray-800 rounded" />
					</div>

					{/* File List */}
					<div className="space-y-3">
						{Array.from({ length: 4 }).map((_, fileIndex) => (
							<div
								key={fileIndex}
								className="flex items-center justify-between rounded-lg border border-gray-100 dark:border-gray-800 px-3 py-2"
							>
								<div className="flex items-center space-x-3">
									<div className="h-6 w-6 rounded bg-gray-200 dark:bg-gray-800" />

									<div className="space-y-2">
										<div className="h-3 w-48 bg-gray-200 dark:bg-gray-800 rounded" />
										<div className="h-3 w-28 bg-gray-200 dark:bg-gray-800 rounded" />
									</div>
								</div>

								<div className="h-3 w-12 bg-gray-200 dark:bg-gray-800 rounded" />
							</div>
						))}
					</div>

					{/* Footer / Metadata */}
					<div className="mt-4 flex justify-between items-center">
						<div className="h-3 w-32 bg-gray-200 dark:bg-gray-800 rounded" />

						<div className="flex space-x-2">
							<div className="h-8 w-16 bg-gray-200 dark:bg-gray-800 rounded-md" />
							<div className="h-8 w-16 bg-gray-200 dark:bg-gray-800 rounded-md" />
						</div>
					</div>
				</div>
			))}
		</div>
	);
});

FolderSkeleton.displayName = "FolderSkeleton";

export default FolderSkeleton;