import React, { useRef, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";

function DemoVideoSection({ video }) {
	const videoRef = useRef(null);
	const [isPlaying, setIsPlaying] = useState(false);
	const location = useLocation();
	const navigate = useNavigate();
	useEffect(() => {
		const observer = new window.IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) {
				setIsPlaying(true);
				} else {
				setIsPlaying(false);
				}
			},
			{ threshold: 0.5 }
		);
		if (videoRef.current) {
			observer.observe(videoRef.current);
		}
		return () => {
			if (videoRef.current) observer.unobserve(videoRef.current);
		};
	}, []);

	useEffect(() => {
		if (videoRef.current) {
		if (isPlaying) {
			videoRef.current.play();
		} else {
			videoRef.current.pause();
		}
		}
	}, [isPlaying]);

	return (
		<motion.div
			className="max-w-md w-full bg-white dark:bg-gray-900 rounded-xl shadow-lg overflow-hidden flex flex-col items-center mx-auto"
			initial={{ opacity: 0, y: 40, scale: 0.95 }}
			whileInView={{ opacity: 1, y: 0, scale: 1 }}
			transition={{ duration: 0.6, ease: "easeOut" }}
			viewport={{ once: true, amount: 0.4 }}
		>
			<div className="p-4 w-full flex flex-col items-center">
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

				<motion.div
					className="aspect-w-16 aspect-video w-full mb-4"
					whileHover={{ scale: 1.02 }}
					transition={{ type: "spring", stiffness: 200 }}
				>
				<video
					ref={videoRef}
					loop
					className="w-full h-full rounded-lg bg-black"
					muted
					controls
					controlsList="nodownload"
					onContextMenu={(e) => e.preventDefault()}
				>
					<source src={video.videoUrl} />
					Your browser does not support the video tag.
				</video>
				</motion.div>

				{video.cta?.text && video.cta?.link && (
					<motion.div
						onClick={()=> navigate(video.cta.link,{state:location})}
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
