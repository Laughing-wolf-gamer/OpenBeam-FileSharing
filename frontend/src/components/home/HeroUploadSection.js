import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import logger from "../../utils/logger.utils";
import UploadHistory from "../layouts/UploadHistory";
const SimpleFileUploader = lazy(()=> import("../layouts/SimpleFileUploader"));
const SimpleFolderUploader = lazy(()=> import("../layouts/SimpleFolderUploader"));

const HeroUploadSection = ({
	HeroContent: heroContent,
	scrollRef,
	activeTabs,
	updateActiveTabs,
	onTabKeyDown,
}) => {
	const navigate = useNavigate();
	const defaultHero = {
		title: "Send Files & Folders Instantly",
		subtitle: "SignUp And Up to 100GB - Free & Secure",
		description: "OpenBeam lets you upload files or entire folders..."
	};
	const HeroContent = heroContent || defaultHero;
	const tabKey = useMemo(() => {
		return {
			file: 'openbeam:hero-upload-tab-clicked:file',
			folder: 'openbeam:hero-upload-tab-clicked:folder',
		};
	}, []);

	const [clicked, setClicked] = useState({ file: true, folder: true });

	useEffect(() => {
		try {
			if (typeof window === 'undefined') return;
			const fileClicked = localStorage.getItem(tabKey.file) === '1';
			const folderClicked = localStorage.getItem(tabKey.folder) === '1';
			setClicked({ file: fileClicked, folder: folderClicked });
		} catch {
			logger.warn('Could not access localStorage to get clicked state');
			setClicked({ file: true, folder: true });
		}
	}, [tabKey]);

	const markClicked = (which) => {
		try {
			if (typeof window === 'undefined') return;
			const key = tabKey[which];
			if (!key) return;
			localStorage.setItem(key, '1');
		} catch {
			logger.warn('Could not access localStorage to set clicked state');
		}
		setClicked((prev) => ({ ...prev, [which]: true }));
	};

	const showDot = (which) => {
		if (activeTabs === which) return false;
		return clicked?.[which] === false;
	};

	const onTabClick = (which) => {
		markClicked?.(which);
		updateActiveTabs?.(which);
	};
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

				<div>
					<h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 dark:text-white leading-tight">
						{HeroContent.title}
					</h1>

					<p className="block text-blue-600 font-bold mt-1 text-3xl sm:text-4xl lg:text-5xl">
						{HeroContent.subtitle}
					</p>
				</div>

				{/* Subtext */}
				<p className="text-gray-600 dark:text-gray-300 text-base">
					{HeroContent.description}
				</p>

				<div className="flex flex-wrap justify-center md:justify-start gap-3 text-sm text-gray-700 dark:text-gray-200">
					<span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-full font-medium">
						📁 Folder Uploads
					</span>

					<span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-full font-medium">
						🔗 Instant Links
					</span>

					<span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-full font-medium">
						🔒 Secure Transfer
					</span>

					<span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-full font-medium">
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
								.querySelector('#how-it-works')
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
							aria-label="Uploads"
							onKeyDown={onTabKeyDown}
							className="flex items-center justify-center gap-2 px-4 pt-4"
						>
							<button
								role="tab"
								id="home-files-tab"
								aria-controls="home-files-panel"
								tabIndex={activeTabs === "file" ? 0 : -1}
								aria-selected={activeTabs === "file"}
								onClick={() => onTabClick('file')}
								className={`text-xs sm:text-sm font-medium px-4 py-2 rounded-full transition
								${
									activeTabs === "file"
										? "bg-blue-600 text-white shadow"
										: "bg-white/60 text-gray-700 hover:bg-blue-100"
								}`}
							>
								<span className="inline-flex items-center gap-2">
									<span>Files</span>
									{showDot('file') ? (
										<span className="h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
									) : null}
								</span>
							</button>

							<button
								role="tab"
								id="home-folders-tab"
								aria-controls="home-folders-panel"
								tabIndex={activeTabs === "folder" ? 0 : -1}
								aria-selected={activeTabs === "folder"}
								onClick={() => onTabClick('folder')}
								className={`text-xs sm:text-sm font-medium px-4 py-2 rounded-full transition
								${
									activeTabs === "folder"
										? "bg-green-600 text-white shadow"
										: "bg-white/60 text-gray-700 hover:bg-green-100"
								}`}
							>
								<span className="inline-flex items-center gap-2">
									<span>Folders</span>
									{showDot('folder') ? (
										<span className="h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
									) : null}
								</span>
							</button>
							<button
								type="button"
								role="tab"
								id="home-history-tab"
								aria-controls="home-history-panel"
								aria-selected={activeTabs === "history"}
								tabIndex={activeTabs === "history" ? 0 : -1}
								onClick={() => onTabClick('history')}
								className={`rounded-full px-4 py-2 text-xs font-medium transition sm:text-sm ${
									activeTabs === "history" ? "bg-blue-600 text-white shadow" : "bg-white/60 text-gray-700 hover:bg-blue-100"
								}`}
							>
								History
							</button>
						</div>
						<Suspense
							fallback ={null}
						>
							{activeTabs === "file" && (
								<div id="home-files-panel" role="tabpanel" aria-labelledby="home-files-tab" className="px-2 pb-6 md:pt-2">
									<SimpleFileUploader />
								</div>
							)}
						</Suspense>
						<Suspense
							fallback ={null}
						>
							{activeTabs === "folder" && (
								<div id="home-folders-panel" role="tabpanel" aria-labelledby="home-folders-tab" className="px-2 pb-6 pt-2">
									<SimpleFolderUploader />
								</div>
							)}
						</Suspense>
						{activeTabs === "history" && (
							<div id="home-history-panel" role="tabpanel" aria-labelledby="home-history-tab">
								<UploadHistory />
							</div>
						)}
					</div>
				</div>
			</div>
		</section>
	);
}

export default HeroUploadSection;
