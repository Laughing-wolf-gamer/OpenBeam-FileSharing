import { Upload } from 'lucide-react';

export default function FileDropZone({ getRootProps, getInputProps, isDragActive, user, Setting, className = 'rounded-lg' }) {
	return (
		<div
			{...getRootProps()}
			className={`border-2 border-dashed  p-8 text-center cursor-pointer transition-colors ${
				isDragActive
				? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
				: 'border-gray-300 dark:border-gray-700 hover:border-primary-500 dark:hover:border-primary-500'
			} ${className}`}
		>
			<input {...getInputProps()} />
			<div className="flex flex-col items-center justify-center">
				<Upload className="h-12 w-12 text-primary-500 mb-4" />
				<p className="text-lg text-gray-900 dark:text-white font-medium">
					{isDragActive ? 'Drop the files here...' : 'Drag & drop files here, or click to select files'}
				</p>
				{!isDragActive && (
					<p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
						(Up to {(user ? (Setting?.maximumUploadSizeRegistered ?? 1) : (Setting?.maximumUploadSizeOffline ?? 1))} GB per file for free users)
					</p>
				)}
			</div>
		</div>
	);
}
