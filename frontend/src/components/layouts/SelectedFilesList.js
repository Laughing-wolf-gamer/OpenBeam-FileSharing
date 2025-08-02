import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronRight, FileIcon, X, Trash2 } from 'lucide-react';
import { formatBytes } from '../../utils/fileUtils';

export default function SelectedFilesList({ files, isExpanded, toggleExpand, removeFile, clearAllFiles }) {
	if (!files.length) return null;

	return (
		<div className="mt-6">
			<div className="flex justify-between items-center mb-3">
				<button type="button" onClick={toggleExpand} className="flex items-center group">
					{isExpanded ? (
						<ChevronDown className="w-5 h-5 mr-2 text-gray-600 dark:text-gray-400 group-hover:text-black dark:group-hover:text-white" />
					) : (
						<ChevronRight className="w-5 h-5 mr-2 text-gray-600 dark:text-gray-400 group-hover:text-black dark:group-hover:text-white" />
					)}
					<h3 className="text-lg font-medium text-gray-900 dark:text-white">
						Selected Files ({files.length})
					</h3>
				</button>

				<button
					type="button"
					onClick={clearAllFiles}
					className="flex items-center text-sm text-red-500 hover:text-red-600 dark:hover:text-red-400"
				>
					<Trash2 className="w-4 h-4 mr-1" />
					Clear All
				</button>
			</div>

			<AnimatePresence initial={false}>
				{isExpanded && (
					<motion.ul
						key="file-list"
						initial={{ opacity: 0, height: 0 }}
						animate={{ opacity: 1, height: 'auto' }}
						exit={{ opacity: 0, height: 0 }}
						transition={{ duration: 0.25 }}
						className="overflow-hidden divide-y divide-gray-200 dark:divide-gray-700"
					>
						{files.map((file) => (
							<motion.li
								key={file.id}
								initial={{ opacity: 0, y: -5 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, y: -5 }}
								transition={{ duration: 0.2 }}
								className="py-3 flex justify-between items-center"
							>
								<div className="flex items-center">
									<span className="flex-shrink-0 h-10 w-10 rounded bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
										<FileIcon className="h-5 w-5 text-gray-600 dark:text-gray-400" />
									</span>
									<div className="ml-3 flex-1 overflow-hidden">
										<p className="text-sm font-medium text-gray-900 dark:text-white truncate">{file.name}</p>
										<p className="text-sm text-gray-500 dark:text-gray-400">{formatBytes(file.size)}</p>
									</div>
								</div>
								<button
									type="button"
									onClick={() => removeFile(file.id)}
									className="ml-2 p-1 rounded-full text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
								>
									<span className="sr-only">Remove file</span>
									<X className="h-5 w-5" />
								</button>
							</motion.li>
						))}
					</motion.ul>
				)}
			</AnimatePresence>
		</div>
	);
}
