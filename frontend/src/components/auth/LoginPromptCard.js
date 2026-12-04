import { motion } from 'framer-motion';
import { Users } from 'lucide-react';
import { Button } from '../ui/Button';
import { useAuthOverlay } from '../overlays/AuthOverlay';

const LoginPromptCard = ({
	badgeLabel = 'Account Required',
	title = 'Login to continue',
	description = 'Sign in to securely access your files and personalized features.',
	features = [],
}) => {
	const { open } = useAuthOverlay();

	return (
		<div className="relative min-h-screen bg-gradient-to-br from-gray-50 via-white to-primary-50 dark:from-gray-950 dark:via-gray-900 dark:to-primary-950 flex items-center justify-center px-4 sm:px-6">
			<div className="absolute inset-0 pointer-events-none opacity-40 dark:opacity-60 bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.18),_transparent_55%),_radial-gradient(circle_at_bottom,_rgba(16,185,129,0.16),_transparent_55%)]" />
			<motion.div
				initial={{ opacity: 0, y: 24, scale: 0.98 }}
				animate={{ opacity: 1, y: 0, scale: 1 }}
				transition={{ duration: 0.45, ease: 'easeOut' }}
				className="relative z-10 w-full max-w-lg rounded-2xl bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl border border-primary-100/60 dark:border-primary-900/40 px-6 sm:px-10 py-8 sm:py-10"
			>
				<div className="flex flex-col items-center text-center gap-4">
					<div className="inline-flex items-center justify-center rounded-full bg-primary-50 dark:bg-primary-950 p-3 shadow-sm">
						<Users className="h-8 w-8 text-primary-600 dark:text-primary-400" />
					</div>
					<div>
						<p className="text-xs font-semibold tracking-[0.2em] uppercase text-primary-600 dark:text-primary-400 mb-1">
							{badgeLabel}
						</p>
						<h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
							{title}
						</h2>
					</div>
					<p className="mt-1 text-sm sm:text-base text-gray-600 dark:text-gray-300 max-w-md">
						{description}
					</p>
					{features?.length > 0 && (
						<ul className="mt-3 space-y-1.5 text-xs sm:text-sm text-gray-500 dark:text-gray-400 text-left w-full max-w-md">
							{features.map((item, idx) => (
								<li key={idx} className="flex items-center gap-2">
									<span className="inline-block h-1.5 w-1.5 rounded-full bg-primary-500" />
									{item}
								</li>
							))}
						</ul>
					)}
					<div className="mt-6 w-full max-w-md space-y-3">
						<Button
							fullWidth
							onClick={() => open('login', description)}
							className="text-sm sm:text-base font-semibold shadow-md hover:shadow-lg"
						>
							Login to continue
						</Button>
						<Button
							variant="outline"
							fullWidth
							onClick={() => open('signup', description)}
							className="text-sm sm:text-base font-semibold border-primary-200 dark:border-primary-800 hover:bg-primary-50/40 dark:hover:bg-primary-900/40"
						>
							Create a free account
						</Button>
					</div>
				</div>
			</motion.div>
		</div>
	);
};

export default LoginPromptCard;
