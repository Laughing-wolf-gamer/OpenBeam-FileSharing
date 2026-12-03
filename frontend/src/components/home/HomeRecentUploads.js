import { File as FileIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useUploading } from '../../contexts/UploadingContext';
import { formatBytes } from '../../utils/fileUtils';

export default function HomeRecentUploads() {
	const { user } = useAuth();
	const { RecentUploads } = useUploading();
	const userId = user?._id;
	if (!userId) return null;

	const files = (RecentUploads ?? [])
		.filter(file => file.userId === userId && file.fileType !== 'folder' && !file.dropzoneFile)
		.slice(0, 5);
	if (files.length === 0) return null;

	const now = Date.now();

	return (
		<section aria-labelledby="home-recent-uploads" className="mx-auto max-w-7xl px-6 pb-10">
			<div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
				<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-5">
					<h2 id="home-recent-uploads" className="font-semibold text-gray-900 dark:text-white">
						Recent uploads
					</h2>
					<Link to="/recent-file" className="text-sm font-medium text-blue-700 hover:underline dark:text-blue-300">
						View all recent uploads
					</Link>
				</div>
				<ul className="divide-y divide-gray-100 border-t border-gray-100 dark:divide-gray-700 dark:border-gray-700">
					{files.map(file => {
						const fileId = encodeURIComponent(file.fileId);
						const expired = file.expiresAt && new Date(file.expiresAt).getTime() <= now;
						return (
							<li key={file.fileId} className="flex items-center gap-3 px-4 py-3 sm:px-5">
								<FileIcon aria-hidden="true" className="h-4 w-4 shrink-0 text-gray-500 dark:text-gray-400" />
								<div className="min-w-0 flex-1 text-sm font-medium text-gray-900 dark:text-white">
									{expired ? (
										<span className="block truncate" title={file.filename}>{file.filename}</span>
									) : (
										<Link to={`/download/${fileId}`} title={file.filename} className="block truncate hover:underline">
											{file.filename}
										</Link>
									)}
								</div>
								<span className="shrink-0 text-xs text-gray-600 dark:text-gray-300">
									{expired ? 'Expired' : Number.isFinite(file.size) && formatBytes(file.size)}
								</span>
							</li>
						);
					})}
				</ul>
			</div>
		</section>
	);
}
