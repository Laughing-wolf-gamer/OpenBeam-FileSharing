import { lazy, Suspense, useEffect, useMemo, useState } from 'react';

const TotalProgressView = lazy(() => import('./TotalProgressView'));
const FUN_FACTS = [
	"Did you know? The first 1GB hard drive weighed over 500 pounds.",
	"Fun fact: The word 'byte' was coined in 1956.",
	"Trivia: The first webcam watched a coffee pot at Cambridge University.",
	"Geek fact: A 5-minute 4K video can be several GBs large.",
	"Did you know? The first website is still online at info.cern.ch.",
];
const FACT_INTERVAL_MS = 6000;
const UploadLoadingOverlay = ({
	Elapsed,
	Speed,
	uploading,
	isFullLoading,
	totalProgress,
	className
}) => {
	const [showGame, setShowGame] = useState(false);
	const [factIndex, setFactIndex] = useState(0);
	const [isFactPopping, setIsFactPopping] = useState(false);

	useEffect(() => {
		if (!(uploading || isFullLoading)) return;

		const id = setInterval(() => {
		setFactIndex((prev) => (prev + 1) % FUN_FACTS.length);
		}, FACT_INTERVAL_MS);

		return () => clearInterval(id);
	}, [uploading, isFullLoading]);
	const getSmartFact = () => {
		return FUN_FACTS[factIndex];
	};
	const smartUploadingQuotes = useMemo(() => {
		if(totalProgress < 20) return "Uploading your files safely and securely...";
		if(totalProgress < 40) return "Almost there! Your files are on their way to the cloud...";
		if(totalProgress < 60) return "Great things take time! Your upload is in progress...";
		if(totalProgress < 80) return "Hang tight! We're making sure your files are perfectly uploaded...";
		return "Your files are being uploaded with care and speed...";
	}, [totalProgress]);

	const funFact = useMemo(() => getSmartFact(), [factIndex, totalProgress]);

	useEffect(() => {
		if (!(uploading || isFullLoading)) return;
		setIsFactPopping(true);
		const timeout = setTimeout(() => setIsFactPopping(false), 280);
		return () => clearTimeout(timeout);
	}, [funFact, uploading, isFullLoading]);

	if (!(uploading || isFullLoading)) return null;
	return (
		<div
			className={`fixed inset-0 z-40 bg-white/60 dark:bg-gray-900/60 backdrop-blur-sm flex items-center justify-center ${className}`}
		>
			<div className="w-[70rem] p-6 rounded-2xl bg-slate-50 dark:bg-gray-800 shadow-xl border border-gray-200 dark:border-gray-700 text-center">

				<div className={`mt-1 rounded-lg border border-indigo-300 bg-indigo-50/80 dark:bg-indigo-900/40 justify-center items-center dark:border-indigo-500 px-3 py-2 text-[11px] sm:text-xs text-indigo-900 dark:text-indigo-100 flex gap-2 shadow-sm transform transition-transform duration-300 ease-out ${isFactPopping ? 'scale-105' : 'scale-100'}`}>
					<div>
						<div className="font-semibold tracking-tight mb-0.5">
							Upload fun fact, 💡 Did you know?
						</div>
						<div className="italic">
							{funFact}
						</div>
					</div>
				</div>

				

				<div
					className={`my-6 text-sm text-gray-700 dark:text-gray-200 ${isFactPopping ? 'animate-pulse' : ''}`}
				>
					<div className="flex items-center justify-center gap-3">
						<svg
							className="animate-spin h-6 w-6 text-indigo-600"
							viewBox="0 0 24 24"
							fill="none"
						>
							<circle
								className="opacity-25"
								cx="12"
								cy="12"
								r="10"
								stroke="currentColor"
								strokeWidth="4"
							/>
							<path
								className="opacity-75"
								fill="currentColor"
								d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
							/>
						</svg>
					</div>
					<div className="flex flex-col items-center">
						<button
							onClick={() => window.open("https://coffeegameonline.com", "_blank")}
							className="group relative mt-4 inline-flex items-center gap-2 px-5 py-2.5 
										bg-gradient-to-r from-indigo-500 to-purple-500 
										text-white text-sm font-semibold rounded-full 
										shadow-md hover:shadow-lg 
										transition-all duration-300 ease-in-out 
										hover:scale-105 active:scale-95"
							>
								Play Coffee Game, While You Wait!
							<span className="absolute inset-0 rounded-full bg-white/10 opacity-0 group-hover:opacity-100 transition"></span>
						</button>
					</div>
				</div>


				{typeof totalProgress === 'number' && (
					<div className="mb-4">
						<TotalProgressView
							showLabel={true}
							className="bg-gray-100 dark:bg-gray-700 p-3 rounded-lg"
							value={totalProgress}
						/>
					</div>
				)}

				{(Speed || Elapsed) && (
					<div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mb-4">
						{Speed && (
							<div className="p-3 rounded-lg bg-gray-100 dark:bg-gray-700">
								<div className="text-gray-500 dark:text-gray-400 text-xs">
									Speed
								</div>
								<div className="font-semibold text-gray-900 dark:text-white">
									{Speed}
								</div>
							</div>
						)}

						{Elapsed && (
							<div className="p-3 rounded-lg bg-gray-100 dark:bg-gray-700">
								<div className="text-gray-500 dark:text-gray-400 text-xs">
									Time
								</div>
								<div className="font-semibold text-gray-900 dark:text-white">
									{Elapsed}
								</div>
							</div>
						)}
					</div>
				)}
				{/* Progress reporting paragraph */}
				<div className="mt-3 mb-2 text-xs text-gray-700 dark:text-gray-200">
					{typeof totalProgress === 'number' && totalProgress < 100 && totalProgress > 0 && (
						<span>
							{smartUploadingQuotes}
						</span>
					)}
					{typeof totalProgress === 'number' && totalProgress >= 100 && (
						<span>
							Finalizing your upload. Please wait a moment...
						</span>
					)}
				</div>
			</div>
		</div>
	);
};

export default UploadLoadingOverlay;