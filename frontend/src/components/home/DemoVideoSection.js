import React, { useRef, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { Play, Pause } from "lucide-react"; // fancy icons
import { isBrowser } from "../../utils/browser";

function DemoVideoSection({ video }) {
	const videoRef = useRef(null);
	const [isPlaying, setIsPlaying] = useState(false);
	const [progress, setProgress] = useState(0);
	const location = useLocation();
	const navigate = useNavigate();

	// Auto play/pause on viewport
	useEffect(() => {
		if (!isBrowser || !("IntersectionObserver" in window)) return;

		const observer = new IntersectionObserver(
			([entry]) => setIsPlaying(entry.isIntersecting),
			{ threshold: 0.5 }
		);

		const el = videoRef.current;

		if (el) observer.observe(el);

		return () => {
			if (el) observer.unobserve(el);
			observer.disconnect();
		};
	}, []);

	useEffect(() => {
		if (!videoRef.current) return;
		if (isPlaying) videoRef.current.play();
		else videoRef.current.pause();
	}, [isPlaying]);

	// Progress bar updater
	const handleTimeUpdate = () => {
		if (!videoRef.current) return;
		const progress =
		(videoRef.current.currentTime / videoRef.current.duration) * 100;
		setProgress(progress);
	};

	const togglePlay = () => {
		if (!videoRef.current) return;
		if (videoRef.current.paused) {
			videoRef.current.play();
			setIsPlaying(true);
		} else {
			videoRef.current.pause();
			setIsPlaying(false);
		}
	};

	return (
		<motion.div
			className="max-w-lg w-full bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden flex flex-col h-full items-center mx-auto border border-gray-200 dark:border-gray-700"
			initial={{ opacity: 0, y: 40, scale: 0.95 }}
			whileInView={{ opacity: 1, y: 0, scale: 1 }}
			transition={{ duration: 0.6, ease: "easeOut" }}
			viewport={{ once: true, amount: 0.4 }}
		>
			<div className="p-5 w-full flex flex-col items-center">
				<motion.h3
					className="text-lg font-bold text-gray-900 dark:text-white mb-2 text-center"
					initial={{ opacity: 0, y: 10 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.2, duration: 0.5 }}
				>
					{video.title}
				</motion.h3>

				<motion.p
					className="text-sm text-gray-600 dark:text-gray-300 mb-4 text-center"
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					transition={{ delay: 0.4, duration: 0.5 }}
				>
					{video.description}
				</motion.p>

				{/* Fancy video player */}
				<motion.div
					className="relative aspect-video w-full mb-4 rounded-xl overflow-hidden shadow-lg group"
					whileHover={{ scale: 1.02 }}
					transition={{ type: "spring", stiffness: 200 }}
				>
					<video
						ref={videoRef}
						loop
						muted
						onTimeUpdate={handleTimeUpdate}
						className={`w-full h-full object-cover bg-black transition-all ${
							isPlaying ? "ring-4 ring-primary-500" : ""
						}`}
						controls={false}
						controlsList="nodownload"
						onContextMenu={(e) => e.preventDefault()}
					>
						<source src={video.videoUrl} />
						Your browser does not support the video tag.
					</video>

					{!isPlaying && video.thumbnailUrl && (
						<img
							src={video.thumbnailUrl}
							alt="Video thumbnail"
							className="absolute inset-0 w-full h-full object-cover"
						/>
					)}

					{/* Overlay Play/Pause + Fullscreen buttons - only visible on hover */}
					<div className="absolute inset-0 flex  items-center justify-center bg-black/40 hover:bg-black/50 transition opacity-0 group-hover:opacity-100">
						<motion.button
							onClick={togglePlay}
							className="mx-2 p-3 bg-white/20 rounded-full hover:bg-white/30 transition"
							whileTap={{ scale: 0.9 }}
						>
							{isPlaying ? (
								<Pause className="w-8 h-8 text-white drop-shadow-lg" />
							) : (
								<Play className="w-8 h-8 text-white drop-shadow-lg" />
							)}
						</motion.button>

						<motion.button
							onClick={() => {
								if (videoRef.current) {
									if (document.fullscreenElement) {
										document.exitFullscreen();
									} else {
										videoRef.current.requestFullscreen();
									}
								}
							}}
							className="mx-2 p-3 bg-white/20 rounded-full hover:bg-white/30 transition"
							whileTap={{ scale: 0.9 }}
						>
							{/* You can replace with a better fullscreen icon */}
							<svg
								xmlns="http://www.w3.org/2000/svg"
								fill="none"
								viewBox="0 0 24 24"
								strokeWidth="2"
								stroke="white"
								className="w-8 h-8 drop-shadow-lg"
							>
								<path
								strokeLinecap="round"
								strokeLinejoin="round"
								d="M4 8V4h4M20 8V4h-4M4 16v4h4m12-4v4h-4"
								/>
							</svg>
						</motion.button>
					</div>

					{/* Progress bar */}
					<div className="absolute bottom-0 left-0 w-full h-1 bg-gray-700">
						<motion.div
							className="h-1 bg-primary-500"
							initial={{ width: "0%" }}
							animate={{ width: `${progress}%` }}
							transition={{ ease: "linear" }}
						/>
					</div>
				</motion.div>


				{video.cta?.text && video.cta?.link && (
					<motion.div
						onClick={() => navigate(video.cta.link, { state: location })}
						className="mt-2 inline-block cursor-pointer px-6 py-2 bg-primary-600 text-white font-semibold rounded-full shadow hover:bg-primary-700 transition"
						whileHover={{ scale: 1.05 }}
						whileTap={{ scale: 0.95 }}
					>
						{video.cta.text}
					</motion.div>
				)}
			</div>
		</motion.div>
	);
}

export default DemoVideoSection;
