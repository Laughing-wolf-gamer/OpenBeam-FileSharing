import { AnimatePresence, motion } from "framer-motion";
import { Users, ArrowRight, X } from "lucide-react";
import { Link } from "react-router-dom";

const LiveShareBannerAd = ({ showBanner, handleDismiss }) => {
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
					href="/live-share"
					target="_blank"
					rel="noreferrer noopener"
					className="rounded-r-2xl bg-primary-600 text-white shadow-xl pl-3 pr-4 py-3 flex flex-col justify-center gap-1 group-hover:bg-primary-700 transition-colors cursor-pointer"
				>
					<span className="text-[10px] font-semibold uppercase tracking-widest opacity-80 flex items-center gap-1">
						<Users className="h-3 w-3" />
						Live Share
					</span>
					<span className="text-xs sm:text-sm font-medium leading-snug">
						Collaborate in real-time and share files instantly.
					</span>
					<span className="text-[10px] sm:text-xs opacity-90 flex items-center gap-1">
						Explore Live Sharing features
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
