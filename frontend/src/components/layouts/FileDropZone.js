import { UploadCloud, File, FolderOpen, Sparkles, Plus } from "lucide-react";

export default function FileDropZone({
	getRootProps,
	getInputProps,
	isDragActive,
	user,
	Setting,
	className = "rounded-2xl",
}) {
	return (
		<div
			{...getRootProps({
				role: "button",
				tabIndex: 0,
			})}
			className={`relative overflow-hidden p-6 sm:p-8 lg:p-10 text-center cursor-pointer transition-all
				bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-800 dark:via-gray-900 dark:to-gray-950
				border-2 border-dashed rounded-2xl shadow-xl
				${isDragActive
					? "border-primary-500 bg-primary-50/60 dark:bg-primary-900/30"
					: "border-gray-300 dark:border-gray-700 hover:border-primary-500"
				}
				${className}`}
		>
			{/* ✨ Floating Animated Items (hidden on very small screens) */}
			<div className="absolute inset-0 pointer-events-none">
				<File className="hidden sm:block floating-icon left-6 sm:left-10 top-6 sm:top-10 text-blue-400 opacity-25 sm:opacity-30 h-6 w-6 sm:h-8 sm:w-8 md:h-10 md:w-10" />
				<FolderOpen className="hidden sm:block floating-icon right-6 sm:right-12 top-14 sm:top-20 text-green-400 opacity-25 sm:opacity-30 h-7 w-7 sm:h-9 sm:w-9 md:h-10 md:w-10" />
				<Sparkles className="hidden sm:block floating-icon left-1/3 bottom-10 text-yellow-400 opacity-30 h-5 w-5 sm:h-7 sm:w-7" />
				<UploadCloud className="hidden md:block floating-icon right-1/4 bottom-14 text-blue-300 opacity-25 h-7 w-7 md:h-9 md:w-9" />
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
						0% { transform: translateY(0px) rotate(0deg); }
						50% { transform: translateY(-12px) rotate(6deg); }
						100% { transform: translateY(0px) rotate(0deg); }
					}

					@media (prefers-reduced-motion: reduce) {
						.floating-icon { animation: none !important; }
					}
				`}
			</style>

			{/* Hidden input */}
			<input {...getInputProps()} className="hidden" />

			{/* Main content */}
			<div className="relative z-10 flex flex-col items-center justify-center">
				<UploadCloud
					className={`text-primary-500 mb-4 sm:mb-6 transition-transform duration-300 
						${isDragActive ? "animate-bounce scale-105" : "animate-pulse group-hover:scale-105 group-hover:rotate-3"}
						h-12 w-12 sm:h-16 sm:w-16 md:h-20 md:w-20`}
					aria-hidden="true"
				/>

				<h3 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2 sm:mb-3">
					{isDragActive ? "Drop it now!" : "Upload to the beam"}
				</h3>

				<p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mb-5 sm:mb-6">
					{isDragActive ? "We’re ready to catch your files" : "Drag & drop or click here"}
				</p>

				<div
					className="flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-full bg-primary-500 text-white
					shadow-lg hover:bg-primary-600 hover:scale-105 active:scale-95 transition-all duration-200"
					aria-hidden="true"
				>
					<Plus className="h-7 w-7 sm:h-9 sm:w-9 md:h-10 md:w-10" strokeWidth={2.5} />
				</div>

				{!isDragActive && (
					<p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-4 max-w-xs sm:max-w-none">
						(Any File Type Up to{" "}
						{user
							? (Setting?.maximumUploadSizeRegistered ?? 1)
							: (Setting?.maximumUploadSizeOffline ?? 1)}{" "}
						GB)
					</p>
				)}
			</div>
		</div>
	);
}
