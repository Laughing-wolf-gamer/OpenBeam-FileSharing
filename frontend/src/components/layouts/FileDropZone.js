import {
	FaCloudDownloadAlt,
	FaCloudUploadAlt,
	FaFileImport,
	FaFolderOpen,
	FaHandSparkles
} from "react-icons/fa";
import { CiCirclePlus } from "react-icons/ci";
import { memo } from "react";

export default memo(function FileDropZone({
	getRootProps,
	getInputProps,
	isDragActive,
	maximumUploadSize = 50,
	className = "rounded-2xl",
}) {
	return (
		<div
			{...getRootProps({
				role: "button",
				tabIndex: 0,
			})}
			className={`group relative overflow-hidden p-3 sm:p-5 lg:p-7 text-center cursor-pointer transition-all duration-300
				backdrop-blur-xl
				bg-white/70 dark:bg-gray-900/70
				border-2 border-dashed rounded-2xl shadow-xl
				
				${isDragActive
					? "border-primary-500 scale-[1.02] bg-primary-50/60 dark:bg-primary-900/30 shadow-primary-500/30"
					: "border-gray-300 dark:border-gray-700 hover:border-primary-500 hover:shadow-primary-500/20"
				}
				${className}`}
		>

			{/* 🌈 Animated Glow Border */}
			<div className="absolute inset-0 rounded-2xl pointer-events-none opacity-0 group-hover:opacity-100 transition duration-500">
				<div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-primary-400 via-blue-400 to-purple-500 blur-xl opacity-20 animate-pulse" />
			</div>

			{/* Floating Icons */}
			<div className="absolute inset-0 pointer-events-none">
				<FaFileImport className="floating-icon left-6 top-6 text-blue-400 opacity-20 w-8 h-8" />
				<FaFolderOpen className="floating-icon right-10 top-16 text-green-400 opacity-20 w-9 h-9" />
				<FaHandSparkles className="floating-icon left-1/3 bottom-10 text-yellow-400 opacity-25 w-7 h-7" />
				<FaCloudDownloadAlt className="floating-icon right-1/4 bottom-14 text-blue-300 opacity-20 w-9 h-9" />
			</div>

			<style>
				{`
					.floating-icon {
						position: absolute;
						animation: floaty 6s ease-in-out infinite;
					}
					.floating-icon:nth-child(2) { animation-delay: 2s; }
					.floating-icon:nth-child(3) { animation-delay: 4s; }
					.floating-icon:nth-child(4) { animation-delay: 1s; }

					@keyframes floaty {
						0% { transform: translateY(0px) scale(1) rotate(0deg); }
						50% { transform: translateY(-14px) scale(1.05) rotate(5deg); }
						100% { transform: translateY(0px) scale(1) rotate(0deg); }
					}

					@media (prefers-reduced-motion: reduce) {
						.floating-icon { animation: none !important; }
					}
				`}
			</style>

			{/* Hidden input */}
			<input {...getInputProps()} className="hidden" />

			{/* Content */}
			<div className="relative z-10 flex flex-col items-center justify-center">

				{/* Upload Icon */}
				<FaCloudUploadAlt
					className={`text-primary-500 mb-5 transition-all duration-300
						${isDragActive
							? "animate-bounce scale-110"
							: "group-hover:scale-110 group-hover:rotate-6"}
						w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20`}
				/>

				{/* Title */}
				<h3 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2">
					{isDragActive ? "Drop it now 🚀" : "Upload to the Beam"}
				</h3>

				{/* Subtitle */}
				<p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mb-6">
					{isDragActive
						? "We’re ready to catch your files"
						: "Drag & drop or click to browse"}
				</p>

				{/* CTA Button */}
				<div
					className="flex items-center justify-center w-16 h-16 md:w-20 md:h-20 rounded-full
					bg-gradient-to-br from-primary-500 to-primary-600 text-white
					shadow-lg hover:shadow-xl
					hover:scale-110 active:scale-95
					transition-all duration-300"
				>
					<CiCirclePlus className="w-8 h-8 md:w-10 md:h-10" strokeWidth={2.5} />
				</div>

				{/* Info */}
				{!isDragActive && (
					<p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-4">
						Max file size:{" "}
						<span className="font-semibold text-primary-500">
							{maximumUploadSize} MB
						</span>
					</p>
				)}
			</div>
		</div>
	);
});