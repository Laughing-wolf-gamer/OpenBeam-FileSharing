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
			className={`relative overflow-hidden p-10 text-center cursor-pointer transition-all
				bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-800 dark:via-gray-900 dark:to-gray-950
				border-2 border-dashed rounded-2xl shadow-xl
				${isDragActive
					? "border-primary-500 bg-primary-50/60 dark:bg-primary-900/30"
					: "border-gray-300 dark:border-gray-700 hover:border-primary-500"
				}
				${className}`}
		>
			{/* ✨ Floating Animated Items */}
			<div className="absolute inset-0 pointer-events-none">
				<File className="floating-icon left-10 top-10 text-blue-400 opacity-30" size={32} />
				<FolderOpen className="floating-icon right-12 top-20 text-green-400 opacity-30" size={36} />
				<Sparkles className="floating-icon left-1/3 bottom-12 text-yellow-400 opacity-40" size={28} />
				<UploadCloud className="floating-icon right-1/4 bottom-16 text-pink-400 opacity-30" size={34} />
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
					50% { transform: translateY(-15px) rotate(8deg); }
					100% { transform: translateY(0px) rotate(0deg); }
				}
				`}
			</style>

			{/* Hidden input */}
			<input {...getInputProps()} className="hidden" />

			{/* Main content */}
			<div className="relative z-10 flex flex-col items-center justify-center">
				<UploadCloud
				className={`h-16 w-16 text-primary-500 mb-6 transition-transform duration-300 
					${
					isDragActive
						? "animate-bounce scale-110"
						: "animate-pulse group-hover:scale-110 group-hover:rotate-6"
					}`}
				/>

				<h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
					{isDragActive ? "Drop it now!" : "Upload to the beam"}
				</h3>

				<p className="text-gray-600 dark:text-gray-400 mb-6">
				{isDragActive
					? "We’re ready to catch your files"
					: "Drag & drop or click here"}
				</p>

				{/* ✅ Large Plus Icon Button */}
				<div
					className="flex items-center justify-center w-20 h-20 rounded-full bg-primary-500 text-white
					shadow-lg hover:bg-primary-600 hover:scale-105 active:scale-95 transition-all duration-200"
				>
					<Plus size={40} strokeWidth={2.5} />
				</div>

				{!isDragActive && (
					<p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
						(Any File Type Up to{" "}
						{user
							? Setting?.maximumUploadSizeRegistered ?? 1
							: Setting?.maximumUploadSizeOffline ?? 1}{" "}
						GB)
					</p>
				)}
			</div>
		</div>
	);
}
