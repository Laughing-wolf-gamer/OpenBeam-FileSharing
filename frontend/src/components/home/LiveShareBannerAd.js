import { AnimatePresence, motion } from "framer-motion";
import { Users, ArrowRight, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
const BannerContent = [
	{
		title: "Live Share",
		description: "Collaborate in real-time and share files instantly.",
		backgroundColor: "bg-primary-600 hover:bg-primary-700",
		cta: "Learn More",
		link: "/live-share",
	},
	{
		title: "Play Games On Browser",
		description: "Enjoy gaming without downloads.\nPlay instantly on your browser.",
		backgroundColor: "bg-gradient-to-r from-yellow-700 to-yellow-500",// need brownish color
		cta: "Try Now",
		link: "https://www.coffeegameonline.com",
	}
];
const LiveShareBannerAd = ({ showBanner, handleDismiss }) => {
	const [currentAdIndex, setCurrentAdIndex] = useState(0);

	useEffect(() => {
		if (!showBanner) return;
		const interval = setInterval(() => {
			setCurrentAdIndex((prevIndex) => (prevIndex + 1) % BannerContent.length);
		}, 5000);
		return () => clearInterval(interval);
	}, [showBanner]);

	const currentAd = useMemo(()=> BannerContent[currentAdIndex], [currentAdIndex]);
	return (
		<AnimatePresence>
			{showBanner && (
				<motion.div
				initial={{ x: -160, opacity: 0 }}
				animate={{ x: 0, opacity: 1 }}
				exit={{ x: -160, opacity: 0 }}
				transition={{ type: 'spring', stiffness: 260, damping: 22 }}
				className="fixed z-40 top-20 lg:bottom-6 left-0 flex items-center group"
			>
			
				<a
					href={currentAd.link}
					target="_blank"
					rel="noreferrer noopener"
					className={`rounded-r-2xl ${currentAd.backgroundColor} text-white shadow-xl pl-3 pr-4 py-3 flex flex-col justify-center gap-1 group-hover:opacity-90 transition-opacity cursor-pointer`}
				>
					<span className="text-[10px] font-semibold uppercase tracking-widest opacity-80 flex items-center gap-1">
						<Users className="h-3 w-3" />
						{currentAd.title}
					</span>
					<p className="text-xs sm:text-sm font-medium leading-snug whitespace-pre-line">
						{currentAd.description}
					</p>
					<span className="text-[10px] sm:text-xs opacity-90 flex items-center gap-1">
						{currentAd.cta}
						<ArrowRight className="h-3 w-3" />
					</span>
				</a>
				<button
					type="button"
					onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDismiss(); }}
					className="ml-1 rounded-r-full bg-gray-900/80 text-gray-200 text-[10px] px-1.5 py-1 inline-flex items-center justify-center hover:bg-gray-800/90"
				>
					<X/>
				</button>
			</motion.div>
		)}
		</AnimatePresence>
	);
};

export default LiveShareBannerAd;
