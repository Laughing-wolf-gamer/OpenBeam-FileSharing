import { useNavigate } from "react-router-dom";
import { FEATURE_TRAIN_ITEMS } from "../../config";
import SimpleFileUploader from "../layouts/SimpleFileUploader";
import SimpleFolderUploader from "../layouts/SimpleFolderUploader";

const HeroUploadSection = ({
	HeroContent,
	scrollRef,
	activeTabs,
	updateActiveTabs,
	onTabKeyDown,
}) => {
	const navigate = useNavigate();
	return(
		<section
			className="w-full max-w-7xl mx-auto px-6 pt-2 pb-5"
			aria-label="File and folder upload section"
		>
			<div className="grid md:grid-cols-2 gap-12 items-center">
				
				{/* LEFT: Content */}
				<div className="space-y-6 text-center md:text-left max-w-xl mx-auto md:mx-0">
				<div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 text-xs font-medium">
					⚡ Fast • Secure • No Signup
				</div>

				<h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 dark:text-white leading-tight">
					{HeroContent?.title || "Send Files & Folders Instantly"}
					<span className="block text-blue-600 mt-1">
						{HeroContent?.subtitle || "Up to 100GB — Free & Secure"}
					</span>
				</h1>

				{/* Subtext */}
				<p className="text-gray-600 dark:text-gray-300 text-base">
					{HeroContent?.description || "OpenBeam lets you upload files or entire folders and generate secure shareable links in seconds. No signup, no setup , just simple and fast file sharing."}
				</p>

				<div className="flex flex-wrap justify-center md:justify-start gap-3 text-xs sm:text-sm text-gray-500">
					<span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-full">
						📁 Folder Uploads
					</span>
					<span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-full">
						🔗 Instant Links
					</span>
					<span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-full">
						🔒 Secure Transfer
					</span>
					<span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-full">
						🎨 Design Your Download Page
					</span>
				</div>

				{/* CTA row */}
				<div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
					<button
						onClick={() => navigate("/upload")}
						className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition shadow"
					>
						Start Uploading
					</button>

					<button
						onClick={() =>
							document
								.querySelector('[aria-label="Upload type"]')
								?.scrollIntoView({ behavior: "smooth" })
						}
						className="px-6 py-3 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
					>
						See How It Works
					</button>
				</div>
			</div>

				{/* RIGHT: Upload Card */}
				<div className="w-full flex justify-center">
					<div className="w-full max-w-md backdrop-blur-sm bg-white/70 dark:bg-gray-800/60 rounded-xl shadow-lg border border-blue-100 dark:border-gray-700">
						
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
							<div className="px-2 pb-6 md:pt-2">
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
			</div>
		</section>
	);
}

export default HeroUploadSection;