import { memo, useCallback, useState } from "react";
import { FaFolderOpen } from "react-icons/fa";

const FolderDropZone = memo(
	({ processFiles, getFilesFromDataTransferItems }) => {
		const [isDragging, setIsDragging] = useState(false);

		const handleDrop = useCallback(
			async (e) => {
				e.preventDefault();
				e.stopPropagation();
				setIsDragging(false);

				const items = e.dataTransfer.items;
				if (!items) return;

				const files = await getFilesFromDataTransferItems(items);
				processFiles(files);
			},
			[processFiles, getFilesFromDataTransferItems]
		);

		const handleDragOver = useCallback((e) => {
			e.preventDefault();
			e.stopPropagation();
			e.dataTransfer.dropEffect = "copy";
		}, []);

		const handleDragEnter = () => setIsDragging(true);
		const handleDragLeave = () => setIsDragging(false);

		return (
			<div
				className="w-full"
				onDrop={handleDrop}
				onDragOver={handleDragOver}
				onDragEnter={handleDragEnter}
				onDragLeave={handleDragLeave}
			>
				<input
					type="file"
					webkitdirectory="true"
					directory="true"
					multiple
					onChange={(e) =>
						processFiles(Array.from(e.target.files))
					}
					className="hidden"
					id="folderUploadInput"
				/>

				<label htmlFor="folderUploadInput" className="block cursor-pointer">
					<div
						className={`group relative border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition-all duration-300
						${
							isDragging
								? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 scale-[1.02]"
								: "border-gray-300 dark:border-gray-700 hover:border-blue-400 bg-white/80 dark:bg-gray-900/70"
						}`}
					>
						{/* Icon */}
						<div className="flex justify-center mb-4">
							<div
								className={`p-4 rounded-full transition ${
									isDragging
										? "bg-blue-100 dark:bg-blue-800"
										: "bg-gray-100 dark:bg-gray-800 group-hover:bg-blue-100 dark:group-hover:bg-blue-800"
								}`}
							>
								<FaFolderOpen className="h-8 w-8 text-yellow-500" />
							</div>
						</div>

						{/* Title */}
						<p className="text-lg sm:text-xl font-semibold text-gray-800 dark:text-white">
							Drop your folder here
						</p>

						{/* Subtitle */}
						<p className="text-sm text-gray-500 mt-2">
							or <span className="text-blue-600 font-medium">browse</span> from your device
						</p>

						{/* Extra info */}
						<p className="text-xs text-gray-400 mt-3">
							Folder structure will be preserved automatically
						</p>

						{/* Drag overlay */}
						{isDragging && (
							<div className="absolute inset-0 flex items-center justify-center bg-blue-500/10 rounded-2xl">
								<p className="text-blue-600 font-medium text-sm">
									Release to upload
								</p>
							</div>
						)}
					</div>
				</label>
			</div>
		);
	}
);

export default FolderDropZone;