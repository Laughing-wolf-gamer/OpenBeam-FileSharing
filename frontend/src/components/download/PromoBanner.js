import { Megaphone, X, Upload, FolderUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import logger from "../../utils/logger.utils";
import { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";

export default function PromoBanner() {
	const { user } = useAuth();

	const STORAGE_KEY = "promo:download:banner:hiddenUntil";

	const [visible, setVisible] = useState(() => {
		try {
		const until = Number(localStorage.getItem(STORAGE_KEY) || 0);
		return Date.now() > until;
		} catch (error) {
		logger.error("Failed to check promo banner visibility", error);
		return true;
		}
	});

	const hideForDays = (days = 7) => {
		try {
		localStorage.setItem(
			STORAGE_KEY,
			String(Date.now() + days * 86400000)
		);
		} catch (error) {
		logger.error("Failed to hide promo banner", error);
		} finally {
		setVisible(false);
		}
	};

	// Hide for logged-in users (optional behavior)
	if (visible) return null;

	return (
		<motion.div
			initial={{ opacity: 0, y: -20 }}
			animate={{ opacity: 1, y: 0 }}
			exit={{ opacity: 0, y: -20 }}
			transition={{ duration: 0.25 }}
			className="w-full mb-6"
		>
			<div className="relative w-full rounded-2xl border border-green-400/30 shadow-lg bg-gradient-to-r from-primary-600 via-primary-500 to-primary-600 text-white overflow-hidden">
			<div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 px-6 py-6">
				{/* Left Section */}
				<div className="flex items-start gap-4 flex-1">
				<div className="flex items-center justify-center h-12 w-12 rounded-xl bg-white/15 backdrop-blur-sm shrink-0">
					<Megaphone className="h-6 w-6" />
				</div>

				<div className="space-y-1">
					<h2 className="text-lg sm:text-xl font-semibold leading-tight">
					Fast & Secure File Sharing
					</h2>

					<p className="text-sm sm:text-base text-white/90 max-w-xl">
					Upload files instantly or share entire folders in one click.
					No limits. No hassle. Start using OpenBeam now.
					</p>
				</div>
				</div>

				{/* Right Section (Buttons) */}
				<div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
				<a
					href="/upload"
					className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-primary-700 hover:bg-green-50 text-sm font-semibold transition shadow-sm w-full sm:w-auto"
				>
					<Upload className="h-4 w-4" />
					Upload Files
				</a>

				<a
					href="/folder-upload"
					className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-white/70 text-white hover:bg-white/10 text-sm font-semibold transition w-full sm:w-auto"
				>
					<FolderUp className="h-4 w-4" />
					Upload Folder
				</a>
				</div>

				{/* Close Button */}
				<button
				onClick={() => hideForDays(1)}
				className="absolute top-3 right-3 p-2 rounded-full bg-white/10 hover:bg-white/20 transition"
				aria-label="Dismiss banner"
				>
				<X className="h-4 w-4" />
				</button>
			</div>
			</div>
		</motion.div>
	);
}