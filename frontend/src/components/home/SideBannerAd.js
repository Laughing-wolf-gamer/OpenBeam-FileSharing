import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";

const SideBannerAd = ({ showSideBanner, handleDismissBanner }) => {
	return (
		<AnimatePresence>
			{showSideBanner && (
				<motion.a
					href="https://www.profitablecpmratenetwork.com/g0a39h5r?key=d58b814b9978c2b77f3c2269133ea6e5"
					target="_blank"
					rel="noreferrer noopener"
					initial={{ x: 160, opacity: 0 }}
					animate={{ x: 0, opacity: 1 }}
					exit={{ x: 160, opacity: 0 }}
					transition={{ type: 'spring', stiffness: 260, damping: 22 }}
					className="fixed z-40 top-1/2 hidden -translate-y-1/2 right-0 md:flex items-center group"
				>
					<button
						type="button"
						onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDismissBanner(); }}
						className="mr-1 rounded-l-full bg-gray-900/80 text-gray-200 text-[10px] px-1.5 py-1 inline-flex items-center justify-center hover:bg-gray-800/90"
					>
						<X/>
					</button>
					<div className="rounded-l-2xl bg-primary-600 text-white shadow-xl pl-4 pr-3 py-3 flex flex-col justify-center gap-1 group-hover:bg-primary-700 transition-colors cursor-pointer">
						<span className="text-[10px] font-semibold uppercase tracking-widest opacity-80">
							Ad
						</span>
						<span className="text-xs sm:text-sm font-medium leading-snug">
							Visit our partner site for a special offer
						</span>
						<span className="text-[10px] sm:text-xs opacity-90 flex items-center gap-1">
							Opens external website
							<ArrowRight className="h-3 w-3" />
						</span>
					</div>
				</motion.a>
			)}
		</AnimatePresence>
	);
};
export default SideBannerAd;