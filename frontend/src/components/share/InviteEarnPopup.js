import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import InviteEarnSection from './InviteEarnSection';

export default function InviteEarnPopup({ open, onClose, toast }) {
	return (
		<AnimatePresence>
			{open && (
				<motion.div
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					className="fixed inset-0 z-50 flex items-center justify-center"
				>
					<div
						className="absolute inset-0 bg-black/40"
						onClick={() => onClose?.('dismiss')}
					/>
					<motion.div
						initial={{ scale: 0.9, opacity: 0 }}
						animate={{ scale: 1, opacity: 1 }}
						exit={{ scale: 0.9, opacity: 0 }}
						className="relative w-full sm:max-w-md mx-4 bg-white dark:bg-gray-900 rounded-2xl shadow-xl overflow-hidden"
					>
						<div className="flex items-center justify-between px-4 py-3 border-b dark:border-gray-800">
							<button
								type="button"
								onClick={() => onClose?.('dismiss')}
								className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
							>
								<X className="h-4 w-4 text-gray-600 dark:text-gray-300" />
							</button>
						</div>
						<div className="p-2">
							<InviteEarnSection toast={toast} />
						</div>
					</motion.div>
				</motion.div>
			)}
		</AnimatePresence>
	);
}
