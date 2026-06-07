import React, { useRef, useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { Play, Pause, Maximize2, Minimize2, X } from "lucide-react";

const controlContainerStyle = {
	position: "absolute",
	top: 10,
	right: 10,
	display: "flex",
	gap: 8,
	zIndex: 10
};

function isYouTubeUrl(url) {
	return /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\//.test(url);
}

function isInstagramUrl(url) {
	return /instagram\.com\/(p|reel|reels)\//.test(url);
}
function isYouTubeShort(url) {
	return /youtube\.com\/shorts\//.test(url);
}

function getYouTubeEmbedUrl(url) {
	try {
		const parsed = new URL(url);

		if (parsed.pathname.includes("/shorts/")) {
			const id = parsed.pathname.split("/shorts/")[1];
			return `https://www.youtube.com/embed/${id}`;
		}

		if (parsed.hostname === "youtu.be") {
			return `https://www.youtube.com/embed/${parsed.pathname.slice(1)}`;
		}

		const videoId = parsed.searchParams.get("v");
		if (videoId) {
			return `https://www.youtube.com/embed/${videoId}`;
		}

		return null;
	} catch {
		return null;
	}
}

function InstagramEmbed({ url }) {
	useEffect(() => {
		if (!window.instgrm) {
			const script = document.createElement("script");
			script.src = "https://www.instagram.com/embed.js";
			script.async = true;
			script.onload = () => window.instgrm?.Embeds.process();
			document.body.appendChild(script);
		} else {
			window.instgrm.Embeds.process();
		}
	}, [url]);

	return (
		<div style={{ width: "100%", height: "100%" }} className="flex items-center justify-center">
			<blockquote
				className="instagram-media"
				data-instgrm-permalink={url}
				data-instgrm-version="14"
				style={{
					width: "100%",
					minWidth: "100%",
					height: "100%",
					margin: 0
				}}
			/>
		</div>
	);
}

function DemoVideoSection({ video }) {
	const videoRef = useRef(null);
	const location = useLocation();
	const navigate = useNavigate();

	const [isPlaying, setIsPlaying] = useState(false);
	const [progress, setProgress] = useState(0);
	const [playerMode, setPlayerMode] = useState("normal");

	const isYouTube = useMemo(() => isYouTubeUrl(video.videoUrl), [video.videoUrl]);
	const isInstagram = useMemo(() => isInstagramUrl(video.videoUrl), [video.videoUrl]);
	const isShort = useMemo(() => isYouTubeShort(video.videoUrl), [video.videoUrl]);
	const embedUrl = useMemo(() => (isYouTube ? getYouTubeEmbedUrl(video.videoUrl) : null), [isYouTube, video.videoUrl]);
	const containerStyle = useMemo(() => {
		switch (playerMode) {
			case "overlay":
				return {
					position: "fixed",
					inset: 0,
					background: "rgba(0,0,0,0.9)",
					zIndex: 9999,
					display: "flex",
					alignItems: "center",
					justifyContent: "center"
				};
			case "minimized":
				return {
					position: "fixed",
					bottom: 20,
					right: 20,
					width: isShort ? 220 : 320,
					height: isShort ? 390 : 180,
					zIndex: 9999,
					borderRadius: 12,
					overflow: "hidden",
					boxShadow: "0 10px 30px rgba(0,0,0,0.4)"
				};
			default:
				return {};
		}
	}, [playerMode, isShort]);
	const containerClass = useMemo(
		() => (isShort || isInstagram ? "relative w-full max-w-[400px] aspect-[9/16]" : "relative w-full aspect-video"),
		[isShort, isInstagram]
	);

	useEffect(() => {
		if (isYouTube || isInstagram) return;
		if (!("IntersectionObserver" in window)) return;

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
	}, [isYouTube, isInstagram]);

	useEffect(() => {
		const el = videoRef.current;
		if (!el || isYouTube || isInstagram) return;

		if (isPlaying) el.play();
		else el.pause();
	}, [isPlaying, isYouTube, isInstagram]);

	useEffect(() => {
		return () => {
			const el = videoRef.current;
			if (el && !el.paused) el.pause();
		};
	}, []);

	const handleTimeUpdate = () => {
		const current = videoRef.current;
		if (!current || !current.duration) return;

		const progressValue = (current.currentTime / current.duration) * 100;
		setProgress(Number.isFinite(progressValue) ? progressValue : 0);
	};

	const togglePlay = () => {
		const current = videoRef.current;
		if (!current) return;

		if (current.paused) {
			current.play();
			setIsPlaying(true);
		} else {
			current.pause();
			setIsPlaying(false);
		}
	};

	const openOverlay = () => setPlayerMode("overlay");
	const minimizePlayer = () => setPlayerMode("minimized");
	const closePlayer = () => setPlayerMode("normal");

	const showLocalControls = !isYouTube && !isInstagram;

	const renderVideo = () => {
		if (isInstagram) {
			return (
				<div className="w-full h-full flex items-center justify-center">
					<InstagramEmbed url={video.videoUrl} />
				</div>
			);
		}

		if (isYouTube) {
			return (
				<iframe
					src={embedUrl ?? ""}
					title="YouTube video"
					className="w-full h-full"
					allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
					allowFullScreen
					style={{ border: "none" }}
				/>
			);
		}

		return (
			<video
				ref={videoRef}
				src={video.videoUrl}
				poster={video.thumbnail}
				className="w-full h-full object-cover"
				muted
				loop
				playsInline
				onTimeUpdate={handleTimeUpdate}
			/>
		);
	};

	const renderControls = () => (
		<div style={controlContainerStyle}>
			{playerMode === "normal" && (
				<button onClick={openOverlay} className="p-2 bg-black/50 rounded-full text-white">
					<Maximize2 size={18} />
				</button>
			)}

			{playerMode === "overlay" && (
				<>
					<button onClick={minimizePlayer} className="p-2 bg-black/50 rounded-full text-white">
						<Minimize2 size={18} />
					</button>
					<button onClick={closePlayer} className="p-2 bg-black/50 rounded-full text-white">
						<X size={18} />
					</button>
				</>
			)}

			{playerMode === "minimized" && (
				<>
					<button onClick={openOverlay} className="p-2 bg-black/50 rounded-full text-white">
						<Maximize2 size={18} />
					</button>
					<button onClick={closePlayer} className="p-2 bg-black/50 rounded-full text-white">
						<X size={18} />
					</button>
				</>
			)}
		</div>
	);

	return (
		<div style={containerStyle}>
			<div
				className="max-w-lg w-full bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden flex flex-col h-full items-center mx-auto border border-gray-200 dark:border-gray-700"
			>
				<div className="p-5 w-full flex flex-col items-center">
					<div
						className="text-lg font-bold text-gray-900 dark:text-white mb-2 text-center"
					>
						{video.title}
					</div>

					<div
						className="text-sm text-gray-600 dark:text-gray-300 mb-4 text-center"
					>
						{video.description}
					</div>

					<div
						className={`${containerClass} mb-4 rounded-xl overflow-hidden shadow-lg group bg-black`}
					>
						{renderVideo()}

						{showLocalControls && (
							<div className="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/50 transition opacity-0 group-hover:opacity-100">
								<button
									onClick={togglePlay}
									className="mx-2 p-3 bg-white/20 rounded-full hover:bg-white/30 transition"
								>
									{isPlaying ? (
										<Pause className="w-8 h-8 text-white" />
									) : (
										<Play className="w-8 h-8 text-white" />
									)}
								</button>
							</div>
						)}

						{renderControls()}

						{showLocalControls && (
							<div className="absolute bottom-0 left-0 w-full h-1 bg-gray-700">
								<div
									className="h-1 bg-primary-500"
									initial={{ width: "0%" }}
									animate={{ width: `${progress}%` }}
									transition={{ ease: "linear" }}
								/>
							</div>
						)}
					</div>

					{video.cta?.text && video.cta?.link && (
						<div
							onClick={() => navigate(video.cta.link, { state: location })}
							className="mt-2 inline-block cursor-pointer px-6 py-2 bg-primary-600 text-white font-semibold rounded-full shadow hover:bg-primary-700 transition"
						>
							{video.cta.text}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}

export default DemoVideoSection;
