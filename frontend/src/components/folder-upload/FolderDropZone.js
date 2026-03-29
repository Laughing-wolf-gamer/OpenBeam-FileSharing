import { memo, useCallback } from "react";
import { FaFolderOpen } from "react-icons/fa";

const FolderDropZone = memo(
	({ processFiles, getFilesFromDataTransferItems }) => {
		const handleDrop = useCallback(
			async (e) => {
				e.preventDefault();
				e.stopPropagation();

				const items = e.dataTransfer.items;

				if (!items) return;

				const files =
				await getFilesFromDataTransferItems(items);

				processFiles(files);
			},
			[processFiles, getFilesFromDataTransferItems]
		);

		const handleDragOver = useCallback((e) => {
			e.preventDefault();
			e.stopPropagation();
			e.dataTransfer.dropEffect = "copy";
		}, []);

		return (
			<div
				className="cursor-pointer border-2 border-dashed p-8 text-center rounded-lg"
				onDrop={handleDrop}
				onDragOver={handleDragOver}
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

				<label
					htmlFor="folderUploadInput"
					className="cursor-pointer"
				>
					<div className="group border-2 border-dashed rounded-xl p-6 sm:p-10 text-center hover:border-blue-500 transition bg-white dark:bg-gray-900">
						<FaFolderOpen className="mx-auto h-10 w-10 text-yellow-500 mb-3 group-hover:scale-110 transition" />

						<p className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white">
							Drag & Drop Folder
						</p>

						<p className="text-xs sm:text-sm text-gray-500 mt-1">
							or click to browse (structure preserved)
						</p>
					</div>
				</label>
			</div>
		);
	}
);
export default FolderDropZone;