import { CloudUploadIcon, File, Cloud } from "lucide-react";
import { FEATURE_TRAIN_ITEMS } from "../../config";
import SimpleFileUploader from "../layouts/SimpleFileUploader";
import SimpleFolderUploader from "../layouts/SimpleFolderUploader";

const HeroUploadSection = ({
	HeroContent,
	scrollRef,
	activeTabs,
	updateActiveTabs,
	onTabKeyDown,
}) => (
	<section
		ref={scrollRef}
		className="fixed inset-0 z-0 overflow-hidden flex flex-col justify-center items-center"
		aria-label="File and folder upload section"
	>
		{/* Background gradients */}

		<div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-green-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900" />

		{/* Static background blobs (no animation) */}

		<div className="absolute -top-40 -left-40 w-96 h-96 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-full blur-2xl opacity-20" />

		<div className="absolute top-16 -right-24 w-80 h-80 bg-gradient-to-r from-teal-400 to-green-500 rounded-full blur-2xl opacity-20" />

		<div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[480px] h-[480px] bg-gradient-to-r from-blue-300 to-green-300 rounded-full blur-2xl opacity-15" />

		{/* Static icons */}

		<CloudUploadIcon
			className="absolute left-[10%] top-[22%] text-blue-500 opacity-30"
			size={52}
		/>

		<File
			className="absolute right-[15%] top-[30%] text-teal-500 opacity-30"
			size={48}
		/>

		<Cloud
			className="absolute left-[22%] bottom-[26%] text-green-500 opacity-30"
			size={56}
		/>

		{/* Upload card */}

		<div className="relative z-10 w-full h-fit max-w-7xl mx-auto px-6 flex justify-center">
			<div className="w-full max-w-[30rem] sm:max-w-md mt-32 md:max-w-2xl backdrop-blur-sm bg-white/70 dark:bg-gray-800/60 rounded-xl shadow-lg border border-blue-100 dark:border-gray-700">

				<header className="sr-only text-center px-6 pt-6">
					<h1>
						{HeroContent?.title || 'Effortless File Sharing with OpenBeam'}
					</h1>

					<p>
						{HeroContent?.subtitle || 'Fast, secure device-to-device file sharing without complicated setup.'}
					</p>
				</header>

				{/* Tabs */}

				<div
					role="tablist"
					aria-label="Upload type"
					onKeyDown={onTabKeyDown}
					className="flex items-center justify-center gap-2 px-4 pt-4"
				>
					<button
						role="tab"
						aria-selected={activeTabs === "file"}
						onClick={() => updateActiveTabs("file")}
						className={`text-xs sm:text-sm font-medium px-4 py-2 rounded-full transition
						${
							activeTabs === "file"
								? "bg-blue-600 text-white shadow"
								: "bg-white/60 text-gray-700 hover:bg-blue-100"
						}`}
					>
						Files
					</button>

					<button
						role="tab"
						aria-selected={activeTabs === "folder"}
						onClick={() => updateActiveTabs("folder")}
						className={`text-xs sm:text-sm font-medium px-4 py-2 rounded-full transition
						${
							activeTabs === "folder"
								? "bg-green-600 text-white shadow"
								: "bg-white/60 text-gray-700 hover:bg-green-100"
						}`}
					>
						Folders
					</button>
				</div>

				{activeTabs === "file" && (
					<div className="px-2 pb-6 pt-2">
						<SimpleFileUploader />
					</div>
				)}

				{activeTabs === "folder" && (
					<div className="px-2 pb-6 pt-2">
						<SimpleFolderUploader />
					</div>
				)}

			</div>
		</div>
	</section>
);

export default HeroUploadSection;