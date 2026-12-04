import { motion, AnimatePresence } from "framer-motion";
import {
	X,
	Link as LinkIcon,
	ChevronUp,
	Archive,
	Files,
	Sparkles,
} from "lucide-react";
import { formatBytes } from "../../utils/fileUtils";
import { ProgressBar } from "../ui/ProgressBar";
import { useUploading } from "../../contexts/UploadingContext";
import React, {
	memo,
	useCallback,
	useEffect,
	useMemo,
	useState,
} from "react";
import ToggleSwitch from "../common/ToggleSwitch";
import { FaTrash } from "react-icons/fa";
import { useAuth } from "../../contexts/AuthContext";
import { useAuthOverlay } from "../overlays/AuthOverlay";
import { getAutoIcon } from "../../utils/getAutoIcon";

export default memo(function SelectedFilesList({
	files,
	isExpanded,
	toggleExpand,
	removeFile,
	clearAllFiles,
	shareIds,
	mergeTozipFileIds = [],
	setMergeToZip = () => {},
	tokensPerFile,
	tokenCostDetails = null,
}) {
	const { user } = useAuth();
	const { open: openAuthOverlay } = useAuthOverlay();
	const { getFileProgress } = useUploading();

	const isPremiumUser = useMemo(() => {
		if (!user) return false;
		if (user.role === "admin" || user.role === "superadmin")
			return true;

		return Boolean(user.hasActiveSubscription);
	}, [user]);
	const safeFiles = useMemo(() => {
		return Array.isArray(files)
			? files.filter(f => f && f.id)
			: [];
	}, [files]);

	const totalBytes = useMemo(
		() =>
			Array.isArray(files)
				? files.reduce(
						(sum, file) => sum + Number(file?.size || 0),
						0
				  )
				: 0,
		[files]
	);

	const totalGB = useMemo(
		() => totalBytes / (1024 * 1024 * 1024),
		[totalBytes]
	);
	const tokenCostBreakdown = useMemo(() => {
		const baseUploadCost = Math.max(
			0,
			Number(tokenCostDetails?.baseUploadCost || 0)
		);
		const premiumFeatureCount = Math.max(
			0,
			Number(tokenCostDetails?.premiumFeatureCount || 0)
		);
		const premiumFeatureTokenCost = Math.max(
			0,
			Number(tokenCostDetails?.premiumFeatureTokenCost || 0)
		);
		const premiumPerFileCost =
			premiumFeatureCount * premiumFeatureTokenCost;
		const perFileTotal = Math.max(
			0,
			baseUploadCost + premiumPerFileCost
		);

		return {
			baseUploadCost,
			premiumFeatureCount,
			premiumFeatureTokenCost,
			premiumPerFileCost,
			perFileTotal,
		};
	}, [tokenCostDetails]);
	const effectiveTokensPerFile = useMemo(() => {
		if (!user || isPremiumUser) return 0;
		if (tokenCostDetails != null) {
			return tokenCostBreakdown.perFileTotal;
		}
		return Math.max(0, Number(tokensPerFile || 0));
	}, [
		isPremiumUser,
		tokenCostBreakdown.perFileTotal,
		tokenCostDetails,
		tokensPerFile,
		user,
	]);
	const estimatedTotalTokens = useMemo(() => {
		if (!user || isPremiumUser) return 0;

		return effectiveTokensPerFile * files.length;
	}, [
		effectiveTokensPerFile,
		files,
		isPremiumUser,
		user,
	]);

	

	

	const showTokenCostBreakdown =
		Boolean(user) && !isPremiumUser && tokenCostDetails != null;

	const zipBytes = useMemo(() => {
		if (
			!Array.isArray(files) ||
			!Array.isArray(mergeTozipFileIds)
		)
			return 0;

		const ids = new Set(mergeTozipFileIds);

		return files.reduce((sum, file) => {
			return ids.has(file?.id)
				? sum + Number(file?.size || 0)
				: sum;
		}, 0);
	}, [files, mergeTozipFileIds]);

	const zipGB = useMemo(
		() => zipBytes / (1024 * 1024 * 1024),
		[zipBytes]
	);

	const clearAll = useCallback(() => {
		setMergeToZip([]);
		clearAllFiles?.();
	}, [clearAllFiles, setMergeToZip]);

	const removeFileById = useCallback(
		(id) => {
			setMergeToZip((prev) =>
				prev.filter((fid) => fid !== id)
			);

			removeFile(id);
		},
		[removeFile, setMergeToZip]
	);

	const [zipPreference, setZipPreference] = useState(() => {
		if (!user) return "none";

		return (
			sessionStorage.getItem("pref:addToZip") ||
			"suggest"
		);
	});

	useEffect(() => {
		if (!user) return;

		sessionStorage.setItem(
			"pref:addToZip",
			zipPreference
		);
	}, [zipPreference, user]);

	useEffect(() => {
		if (!user) return;

		if (
			zipPreference === "suggest" &&
			files.length >= 3 &&
			!mergeTozipFileIds.length
		) {
			setMergeToZip(files.map((f) => f.id));
		}
	}, [
		files,
		mergeTozipFileIds,
		zipPreference,
		setMergeToZip,
		user,
	]);

	const handleAddToZipChange = useCallback(
		(fileId, checked) => {
			if (!user) {
				openAuthOverlay("login", "Sign in to combine the selected files into a ZIP archive.");
				return;
			}

			setMergeToZip((prev) =>
				checked
					? [...new Set([...prev, fileId])]
					: prev.filter((id) => id !== fileId)
			);

			if (zipPreference === "suggest") {
				setZipPreference("explicit");
			}
		},
		[
			openAuthOverlay,
			setMergeToZip,
			user,
			zipPreference,
		]
	);

	const allSelected = useMemo(
		() =>
			files.length > 0 &&
			mergeTozipFileIds.length === files.length,
		[files, mergeTozipFileIds]
	);

	const partiallySelected = useMemo(
		() =>
			!allSelected &&
			mergeTozipFileIds.length > 0,
		[allSelected, mergeTozipFileIds]
	);

	const toggleAllZip = useCallback(() => {
		if (!user) {
			openAuthOverlay("login", "Sign in to combine the selected files into a ZIP archive.");
			return;
		}

		if (allSelected) {
			setMergeToZip([]);
			setZipPreference("none");
		} else {
			setMergeToZip(files.map((f) => f.id));
			setZipPreference("all");
		}
	}, [
		allSelected,
		files,
		openAuthOverlay,
		setMergeToZip,
		user,
	]);

	return (
	<div className="w-full mt-4">
		{/* ZIP Suggestion */}
		{files.length > 2 &&
			mergeTozipFileIds.length < files.length &&
			zipPreference !== "none" && (
				<motion.div
					initial={{ opacity: 0, y: -10 }}
					animate={{ opacity: 1, y: 0 }}
					className="
						mb-4
						rounded-2xl
						border
						border-emerald-200
						dark:border-emerald-800
						bg-gradient-to-br
						from-emerald-50
						to-white
						dark:from-emerald-950/30
						dark:to-gray-900
						p-3 sm:p-4
						shadow-sm
					"
				>
					<div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
						<div className="flex items-start gap-3 min-w-0">
							<div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0">
								<Archive className="w-5 h-5 text-emerald-600" />
							</div>

							<div className="min-w-0">
								<p className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white">
									Combine files into ZIP
								</p>

								<p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 break-words">
									Faster sharing and cleaner download experience.
								</p>
							</div>
						</div>

						<div className="flex flex-col xs:flex-row gap-2 w-full sm:w-auto">
							<button
								onClick={toggleAllZip}
								className="
									w-full sm:w-auto
									px-4 py-2
									rounded-xl
									bg-emerald-600
									hover:bg-emerald-700
									text-white
									text-sm
									font-medium
									transition
								"
							>
								Add All
							</button>

							<button
								onClick={() => setZipPreference("none")}
								className="
									w-full sm:w-auto
									px-4 py-2
									rounded-xl
									border
									border-gray-200
									dark:border-gray-700
									text-sm
									hover:bg-gray-100
									dark:hover:bg-gray-800
								"
							>
								Dismiss
							</button>
						</div>
					</div>
				</motion.div>
			)}

		{/* Summary */}
		<div
			className="
				rounded-2xl
				border
				border-gray-200
				dark:border-gray-800
				bg-white
				dark:bg-gray-900
				shadow-sm
				p-3 sm:p-5
			"
		>
			<div className="flex flex-col gap-4">
				{/* Top */}
				<div className="flex flex-wrap gap-4 items-center justify-between">

					{/* Left */}
					<div className="flex flex-col sm:flex-row sm:flex-wrap gap-4 sm:items-center">

						<div className="flex items-center gap-3 min-w-0">
							<div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
								<Files className="w-5 h-5 text-primary-600" />
							</div>

							<div className="min-w-0">
								<p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
									Selected Files
								</p>

								<p className="text-xs text-gray-500">
									{files.length} file{files.length !== 1 ? "s" : ""}
								</p>
							</div>
						</div>

						<div className="hidden sm:block w-px h-10 bg-gray-200 dark:bg-gray-700" />

						<div className="grid dark:text-white grid-cols-2 sm:flex gap-4">
							<div>
								<p className="text-xs text-gray-500">
									Upload
								</p>

								<p className="text-sm font-semibold dark:text-white break-all">
									{formatBytes(totalBytes)}
								</p>
							</div>

							<div>
								<p className="text-xs text-gray-500">
									Approx
								</p>

								<p className="text-sm font-semibold dark:text-white">
									{totalGB.toFixed(2)} GB
								</p>
							</div>
						</div>
					</div>

					{/* Right */}
					<div className="flex flex-col dark:text-white sm:flex-row sm:flex-wrap gap-2 sm:items-center">

						{user && (
							<div
								className="
									w-full sm:w-auto
									px-3 py-2
									rounded-xl
									bg-gray-100
									dark:bg-gray-800
									text-sm
								"
							>
								<div className="flex items-center justify-center sm:justify-start gap-2">
									<Sparkles className="w-4 h-4 text-amber-500 flex-shrink-0" />

									<div className="flex flex-col items-center sm:items-start">
										<span className="font-medium text-center sm:text-left">
											{isPremiumUser
												? "Premium User"
												: `Spending ${estimatedTotalTokens} Tokens`}
										</span>
										{showTokenCostBreakdown && (
											<span className="text-[11px] text-gray-500 dark:text-gray-400 text-center sm:text-left">
												{tokenCostBreakdown.baseUploadCost} base + {tokenCostBreakdown.premiumFeatureCount} premium x {tokenCostBreakdown.premiumFeatureTokenCost} = {tokenCostBreakdown.perFileTotal}/file
											</span>
										)}
									</div>
								</div>
							</div>
						)}

						<div className="flex gap-2 w-full sm:w-auto">
							{files.length > 1 && (
								<button
									onClick={clearAll}
									className="
										flex-1 sm:flex-none
										flex items-center justify-center gap-2
										px-4 py-2
										rounded-xl
										bg-red-50
										dark:bg-red-950/20
										text-red-600
										hover:bg-red-100
										dark:hover:bg-red-900/30
										transition
										text-sm
									"
								>
									<FaTrash className="w-3 h-3" />
									Clear
								</button>
							)}

							<button
								onClick={toggleExpand}
								className="
									flex-1 sm:flex-none
									flex items-center justify-center gap-2
									px-4 py-2
									rounded-xl
									border
									border-gray-200
									dark:border-gray-700
									hover:bg-gray-50
									dark:hover:bg-gray-800
									transition
								"
							>
								<span className="text-sm font-medium">
									{isExpanded ? "Hide" : "Show"}
								</span>

								<ChevronUp
									className={`w-4 h-4 transition-transform ${
										isExpanded ? "" : "rotate-180"
									}`}
								/>
							</button>
						</div>
					</div>
				</div>

				{/* ZIP Summary */}
				<div
					className="
						flex flex-col gap-3
						sm:flex-row
						sm:items-center
						sm:justify-between
						rounded-xl
						bg-gray-50
						dark:bg-gray-800/60
						p-3
					"
				>
					<div className="min-w-0">
						<p className="text-sm font-medium dark:text-white">
							ZIP Archive
						</p>

						<p className="text-xs text-gray-500 break-words">
							{mergeTozipFileIds.length} files •{" "}
							{formatBytes(zipBytes)} •{" "}
							{zipGB.toFixed(2)} GB
						</p>
					</div>

					<div className="flex items-center justify-between sm:justify-end gap-3">
						<ToggleSwitch
							value={allSelected}
							onChange={toggleAllZip}
						/>

						<span className="text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">
							{allSelected
								? "All Zipped"
								: partiallySelected
								? `${mergeTozipFileIds.length}/${files.length}`
								: "ZIP All"}
						</span>
					</div>
				</div>
			</div>
		</div>

		{/* Files */}
		<AnimatePresence>
			{isExpanded && (
				<motion.div
					initial={{
						opacity: 0,
						height: 0,
					}}
					animate={{
						opacity: 1,
						height: "auto",
					}}
					exit={{
						opacity: 0,
						height: 0,
					}}
					className="mt-4 overflow-hidden"
				>
					<ul className="space-y-3">
						{files.map((file) => {
							const id = shareIds?.[file.id] || file.id;

							const progress =
								getFileProgress?.(id) || 0;

							const isDone =
								progress >= 100 &&
								shareIds?.[file.id];

							const inZip =
								mergeTozipFileIds.includes(file.id);

							return (
								<motion.li
									layout
									key={file.id}
									className="
										rounded-2xl
										border
										border-gray-200
										dark:border-gray-800
										bg-white
										dark:bg-gray-900
										overflow-hidden
										shadow-sm
									"
								>
									<div className="p-3 sm:p-4">
										<div className="flex flex-col gap-4">

											{/* Top */}
											<div className="flex items-start gap-3 min-w-0">

												<div
													className="
														w-11 h-11 sm:w-12 sm:h-12
														flex-shrink-0
														rounded-xl
														bg-gray-100
														dark:bg-gray-800
														flex items-center justify-center
													"
												>
													{React.createElement(
														getAutoIcon({
															name: file.name,
															type: file.type,
														}),
														{
															className:
																"w-5 h-5 text-gray-600 dark:text-gray-300",
														}
													)}
												</div>

												<div className="min-w-0 flex-1">
													<div className="flex items-start gap-2">
														<p className="text-sm sm:text-base font-medium break-all dark:text-white">
															{file.name}
														</p>

														{isDone && (
															<a
																href={`/share/${shareIds[file.id]}`}
																target="_blank"
																rel="noreferrer"
																className="flex-shrink-0 mt-1"
															>
																<LinkIcon className="w-4 h-4 text-primary-600" />
															</a>
														)}
													</div>

													<div className="flex flex-wrap items-center gap-2 mt-2">
														<span className="text-xs text-gray-500">
															{formatBytes(file.size)}
														</span>

														{user &&
															!isPremiumUser && (
																<span
																	className="
																		px-2 py-1
																		rounded-full
																		bg-gray-100
																		dark:bg-gray-800
																		text-[11px]
																		font-medium
																		whitespace-nowrap
																	"
																>
																	{effectiveTokensPerFile} token(s)
																</span>
															)}
													</div>
												</div>
											</div>

											{/* Bottom */}
											<div className="flex flex-wrap items-center justify-between gap-3">

												<div className="flex items-center gap-3">
													{files.length > 1 && (
														<ToggleSwitch
															value={inZip}
															disabled={isDone}
															onChange={() =>
																handleAddToZipChange(
																	file.id,
																	!inZip
																)
															}
														/>
													)}

													{!isDone && (
														<div className="text-sm text-gray-500">
															{progress}%
														</div>
													)}
												</div>

												<button
													onClick={() =>
														removeFileById(file.id)
													}
													className="
														w-9 h-9
														rounded-lg
														flex items-center justify-center
														hover:bg-red-50
														dark:hover:bg-red-950/30
														text-gray-400
														hover:text-red-500
														transition
													"
												>
													<X className="w-5 h-5" />
												</button>
											</div>

											{/* Progress */}
											{progress > 0 && !isDone && (
												<div>
													<ProgressBar value={progress} />
												</div>
											)}

											{/* Uploaded */}
											{isDone && (
												<div>
													<span
														className="
															inline-flex
															items-center
															px-3 py-1
															rounded-full
															bg-green-100
															dark:bg-green-900/30
															text-green-700
															dark:text-green-300
															text-xs
															font-medium
														"
													>
														Uploaded
													</span>
												</div>
											)}
										</div>
									</div>
								</motion.li>
							);
						})}
					</ul>
				</motion.div>
			)}
		</AnimatePresence>
	</div>
);
});