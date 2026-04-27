import { motion, AnimatePresence } from "framer-motion";
import { FileIcon, X, Link as LinkIcon, ChevronUp } from "lucide-react";
import { formatBytes } from "../../utils/fileUtils";
import { ProgressBar } from "../ui/ProgressBar";
import { useUploading } from "../../contexts/UploadingContext";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import ToggleSwitch from "../common/ToggleSwitch";
import logger from "../../utils/logger.utils";
import { FaTrash } from "react-icons/fa";
import { useAuth } from "../../contexts/AuthContext";
import { useAuthOverlay } from "../overlays/AuthOverlay";

export default memo(function SelectedFilesList({
	files,
	isExpanded,
	toggleExpand,
	removeFile,
	clearAllFiles,
	shareIds,
	mergeTozipFileIds,
	setMergeToZip,
}) {
	const { user } = useAuth();
	const { open: openAuthOverlay } = useAuthOverlay();
	const { getFileProgress } = useUploading();

	
	const clearAll = useCallback(() => {
		if (files.length === 0) return;
		setMergeToZip([]);
		clearAllFiles?.()
	},[files,shareIds,removeFile,mergeTozipFileIds,setMergeToZip]);
	const removeFileById = useCallback((id) => {
		setMergeToZip((prev) => prev.filter((fid) => fid !== id));
		removeFile(id);
	}, [removeFile]);


	// Only use zip preference if user is logged in
	const [zipPreference, setZipPreference] = useState(() => {
		if (!user) return "none";
		const v = sessionStorage.getItem("pref:addToZip");
		return v || "suggest";
	});

	useEffect(() => {
		if (!user) return;
		sessionStorage.setItem("pref:addToZip", zipPreference);
	}, [zipPreference, user]);

	useEffect(() => {
		if (!user) return;
		if (zipPreference === "suggest" && files.length >= 3 && !mergeTozipFileIds.length) {
			setMergeToZip(files.map((f) => f.id));
		}
	}, [files, mergeTozipFileIds, zipPreference, setMergeToZip, user]);

	const handleAddToZipChange = useCallback(
		(fileId, checked) => {
			if(!user){
				openAuthOverlay("login");
				return;
			}
			setMergeToZip((prev) =>
				checked ? [...new Set([...prev, fileId])] : prev.filter((id) => id !== fileId)
			);
			if (user && zipPreference === "suggest") setZipPreference("explicit");
		},
		[setMergeToZip, zipPreference, user]
	);


	

	const allSelected = useMemo(
		() => files.length && mergeTozipFileIds.length === files.length,
		[files, mergeTozipFileIds]
	);

	const partiallySelected = useMemo(
		() => !allSelected && mergeTozipFileIds.length > 0,
		[allSelected, mergeTozipFileIds]
	);


	const toggleAllZip = useCallback(() => {
		if (!user) {
			openAuthOverlay("login");
			return;
		}
		if (allSelected) {
			setMergeToZip([]);
			setZipPreference("none");
		} else {
			setMergeToZip(files.map((f) => f.id));
			setZipPreference("all");
		}
	}, [allSelected, files, setMergeToZip, zipPreference, user, openAuthOverlay]);

	return (
		<div className="w-full mt-4 sm:mt-6 sm:px-0">
			{files.length > 2 && mergeTozipFileIds.length < files.length && zipPreference != "none" && (
				<div className="flex flex-col md:flex-row items-center justify-between gap-3 mb-3 p-3 rounded-lg border border-emerald-300 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-900/20 shadow-sm">

					<p className="text-xs sm:text-sm md:text-base text-emerald-800 dark:text-emerald-200 text-center md:text-left">
						Combine files into a ZIP for faster sharing.
					</p>

					<div className="flex gap-2">
						<button
							onClick={toggleAllZip}
							className="text-xs sm:text-sm px-3 py-1.5 rounded-md bg-emerald-600 text-white hover:bg-emerald-700"
						>
							Add All
						</button>

						<button
							onClick={() => setZipPreference("none")}
							className="text-xs sm:text-sm underline text-emerald-700 dark:text-emerald-300"
						>
							Dismiss
						</button>
					</div>
				</div>
			)}

			<div className="flex flex-col sm:flex-row justify-between items-center gap-3 mb-3">
				<div className={`flex items-center gap-4 ${files.length < 2 ? 'hidden' : ''}`}>
					<button
						onClick={clearAll}
						className="flex items-center text-xs sm:text-sm text-red-500 hover:text-red-600"
					>
						<FaTrash className="w-4 h-4 mr-1" />
						All
					</button>

					<button
						onClick={toggleAllZip}
						className={`relative inline-flex h-6 w-11 items-center rounded-full transition
							${allSelected ? "bg-primary-600" : partiallySelected ? "bg-green-400" : "bg-gray-300"}`}
					>
						<span
							className={`h-5 w-5 bg-white rounded-full transition transform
								${allSelected ? "translate-x-6" : partiallySelected ? "translate-x-3" : "translate-x-1"}`}
						/>
					</button>

					<span className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
						{allSelected
							? `${files.length} ZIPPED`
							: partiallySelected
							? `${mergeTozipFileIds.length}/${files.length}`
							: "ZIP All"}
					</span>
				</div>

				<button onClick={toggleExpand} className="flex items-center gap-1">
					<span className="text-[14px] sm:text-base dark:text-gray-50 font-medium underline">
						Selected Files ({files.length})
					</span>
					<ChevronUp
						className={`w-5 h-5 transition dark:text-white ${isExpanded ? "rotate-180" : ""}`}
					/>
				</button>
			</div>

			<AnimatePresence>
				{isExpanded && (
					<motion.ul
						initial={{ opacity: 0, height: 0 }}
						animate={{ opacity: 1, height: "auto" }}
						exit={{ opacity: 0, height: 0 }}
						className="max-h-[60vh] sm:max-h-[320px] overflow-y-auto divide-y dark:divide-gray-800 rounded-md p-2 bg-white dark:bg-gray-900"
					>
						{files.map((file) => {
							const id = shareIds?.[file.id] || file.id;
							const progress = getFileProgress?.(id) || 0;
							const isDone = progress >= 100 && shareIds?.[file.id];
							const inZip = mergeTozipFileIds.includes(file.id);

							return (
								<motion.li
									key={file.id}
									initial={{ opacity: 0 }}
									animate={{ opacity: 1 }}
									className="py-3"
								>
									<div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between bg-slate-50 dark:bg-gray-800 rounded-md">

										<div className="flex items-center gap-3 flex-1 w-full">
											<div className="h-10 w-10 flex items-center justify-center bg-slate-50 dark:bg-gray-800 rounded">
												<FileIcon className="w-5 h-5 text-gray-500" />
											</div>

											<div className="w-full">
												<p className="text-sm sm:text-base font-medium truncate dark:text-gray-100 flex items-center gap-2">
													<span className="truncate">{file.name}</span>

													{isDone && (
														<a href={`/share/${shareIds[file.id]}`} target="_blank" rel="noreferrer">
															<LinkIcon className="w-4 h-4 text-primary-600" />
														</a>
													)}
												</p>

												<p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
													{formatBytes(file.size)}
												</p>
											</div>
										</div>

										<div className="flex items-center gap-3">
											{
												files.length > 1 && (
													<ToggleSwitch
														value={inZip}
														disabled={isDone}
														onChange={() => handleAddToZipChange(file.id, !inZip)}
													/>
												)
											}

											{!isDone && (
												<span className="text-xs sm:text-sm text-gray-500 w-10 text-right">
													{progress}%
												</span>
											)}

											<button onClick={() => removeFileById(file.id)}>
												<X className="w-5 h-5 text-gray-400 hover:text-red-500" />
											</button>
										</div>
									</div>

									{/* PROGRESS */}
									{progress > 0 && !isDone && (
										<ProgressBar className="mt-2" value={progress} />
									)}

									{isDone && (
										<p className="text-xs sm:text-sm text-green-600 mt-2">
											Uploaded
										</p>
									)}
								</motion.li>
							);
						})}
					</motion.ul>
				)}
			</AnimatePresence>
		</div>
	);
});