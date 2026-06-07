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
			className={`
				group relative overflow-hidden
				p-4 sm:p-6 lg:p-8
				text-center cursor-pointer
				transition-all duration-300

				bg-white/95 dark:bg-gray-900/95
				backdrop-blur-md

				border-2 border-dashed
				rounded-2xl shadow-xl

				${
					isDragActive
						? "border-primary-500 scale-[1.01] bg-primary-50 dark:bg-primary-950/40 shadow-primary-500/20"
						: "border-gray-300 dark:border-gray-700 hover:border-primary-500 hover:shadow-primary-500/10"
				}

				${className}
			`}
		>
			{/* Glow Effect */}
			<div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500">
				<div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-primary-400 via-blue-400 to-purple-500 blur-2xl opacity-10" />
			</div>

			{/* Floating Background Icons */}
			<div
				className="absolute inset-0 pointer-events-none"
				aria-hidden="true"
			>
				<FaFileImport className="floating-icon left-6 top-6 text-blue-400/20 w-8 h-8" />

				<FaFolderOpen className="floating-icon right-10 top-16 text-green-400/20 w-9 h-9" />

				<FaHandSparkles className="floating-icon left-1/3 bottom-10 text-yellow-400/25 w-7 h-7" />

				<FaCloudDownloadAlt className="floating-icon right-1/4 bottom-14 text-blue-300/20 w-9 h-9" />
			</div>

			<style>
				{`
					.floating-icon {
						position: absolute;
						animation: floaty 8s ease-in-out infinite;
						will-change: transform;
					}

					.floating-icon:nth-child(2) {
						animation-delay: 2s;
					}

					.floating-icon:nth-child(3) {
						animation-delay: 4s;
					}

					.floating-icon:nth-child(4) {
						animation-delay: 1s;
					}

					@keyframes floaty {
						0% {
							transform: translateY(0px);
						}
						50% {
							transform: translateY(-10px);
						}
						100% {
							transform: translateY(0px);
						}
					}

					@media (prefers-reduced-motion: reduce) {
						.floating-icon {
							animation: none !important;
						}
					}
				`}
			</style>

			<input {...getInputProps()} className="hidden" />

			<div className="relative z-10 flex flex-col items-center justify-center">
				<FaCloudUploadAlt
					className={`
						text-primary-500
						mb-5
						w-14 h-14
						sm:w-16 sm:h-16
						md:w-20 md:h-20
						transition-transform duration-300

						${
							isDragActive
								? "animate-bounce scale-110"
								: "group-hover:scale-105"
						}
					`}
				/>

				<h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2">
					{isDragActive
						? "Drop it now 👇🏼"
						: "Upload to the Beam"}
				</h2>

				<p className="text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300 mb-6">
					{isDragActive
						? "We’re ready to catch your files"
						: "Drag & drop or click to browse"}
				</p>

				<div
					className="
						flex items-center justify-center
						w-16 h-16
						md:w-20 md:h-20

						rounded-full
						bg-gradient-to-br
						from-primary-500
						to-primary-600

						text-white
						shadow-lg

						hover:scale-105
						active:scale-95

						transition-transform duration-300
					"
				>
					<CiCirclePlus
						className="w-8 h-8 md:w-10 md:h-10"
						strokeWidth={2.5}
					/>
				</div>

				{!isDragActive && (
					<p className="mt-4 text-sm font-medium text-gray-700 dark:text-gray-300">
						Max file size:{" "}
						<span className="font-bold text-primary-600 dark:text-primary-400">
							{maximumUploadSize}
						</span>
					</p>
				)}
			</div>
		</div>
	);
});