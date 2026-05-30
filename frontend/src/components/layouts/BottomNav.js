import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sun, Moon, SunMoon, Upload, FolderUp, Users, Files, FolderSearch, FileBox, FolderUpIcon, Coins } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAuthOverlay } from '../overlays/AuthOverlay';
import { useTheme } from '../../contexts/ThemeContext';
import { Button } from '../ui/Button';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getVisitedPages, markPageVisited } from '../../utils/visitedPages';

const NewBadge = () => (
	<span
		className="
			absolute
			-top-6
			-right-6

			min-w-[16px]
			h-4

			px-1

			flex
			items-center
			justify-center

			rounded-full

			bg-red-500
			text-white

			text-[8px]
			font-bold
			leading-none

			shadow-sm
			animate-pulse

			select-none
			pointer-events-none
		"
	>
		NEW
	</span>
);
const BottomNav = () => {
	const listRef = useRef(null);
	const [showScrollHint, setShowScrollHint] = useState(false);
	const { user } = useAuth();
	const location = useLocation();
	useEffect(() => {
		markPageVisited(location.pathname);
	}, [location.pathname]);

	const visitedPages = useMemo(() => getVisitedPages(), [location.pathname]);
	const isUnvisited = useMemo(
		() => (path) => !visitedPages.has(path),
		[visitedPages]
	);
	const navigate = useNavigate();
	const { open } = useAuthOverlay();
	const { mode, toggleTheme } = useTheme();

    const items = [
		{ path: '/pricing', label: 'Pricing', icon: Coins },
		{ path: '/upload', label: 'Files', icon: Upload },
		{ path: '/folder-upload', label: 'Folders', icon: FolderUpIcon },
		{ path: '/live-share', label: 'Real-Time', icon: Users },
		{ path: '/blog', label: 'Blogs', icon: Files },
		{ path: '/files', label: 'My Files', icon: Files },
		{ path: '/folder-history', label: 'My Folders', icon: FolderSearch },
		{ path: '/drop-zone', label: 'Drop Zone', icon: FileBox },
	];

	useEffect(() => {
		const hasSeenHint = sessionStorage.getItem("bottomNavScrollHintSeen");

		if (hasSeenHint) return;

		const timer = setTimeout(() => {
			setShowScrollHint(true);
			animateScrollHint();
			sessionStorage.setItem("bottomNavScrollHintSeen", "true");
		}, 1000); // small delay = still smooth UX

		return () => clearTimeout(timer);
	}, []);
	const animateScrollHint = () => {
		const el = listRef.current;

		if (!el) return;

		el.scrollTo({
			left: 80,
			behavior: 'smooth',
		});

		const timeout = setTimeout(() => {
			el.scrollTo({
				left: 0,
				behavior: 'smooth',
			});
		}, 900);
		return () => clearTimeout(timeout);
	};
	useEffect(() => {
		if (showScrollHint) {
			const timeout = setTimeout(() => {
				setShowScrollHint(false);
			}, 3000);
			return () => clearTimeout(timeout);
		}
	}, [showScrollHint]);
	return (
		<nav className="
			fixed
			bottom-0
			left-0
			right-0
			pb-[env(safe-area-inset-bottom)]
			z-50 bg-white/80 dark:bg-gray-900/95 border-t border-gray-200 dark:border-gray-800 shadow-sm sm:hidden
		">
			<ul
				ref={listRef}
				className="
					flex flex-nowrap overflow-x-auto no-scrollbar px-2 space-x-2
				"
			>
				{items.map((item) => {
					const active = location.pathname === item.path;
					const Icon = item.icon;
					return (
						<li
							key={item.label}
							className="flex-shrink-0 w-20"
						>
							<Link 
								to={item.path}
								className={`
										flex
										flex-col
										items-center
										justify-center

										min-h-[64px]

										transition
										active:scale-95

										px-1
										py-2

										relative

										${
											active
												? 'text-primary-600 dark:text-primary-400'
												: 'text-gray-700 dark:text-gray-300'
										}
									`}
								aria-label={item.label}
								title={item.label}
							>
								<Icon size={20} />
								<div className="relative mt-1 flex items-center justify-center">
									<span
										className="
											text-center
											leading-tight
											text-[10px]
											font-medium

											max-w-[64px]
											truncate
										"
									>
										{item.label}
									</span>

									{isUnvisited(item.path) ? <NewBadge /> : null}
								</div>
							</Link>
						</li>
					);
				})}
				<li className="flex-shrink-0 w-20">
					<button
						type="button"
						onClick={toggleTheme}
						className={`w-full flex flex-col items-center transition active:scale-95 justify-center py-2 text-xs ${mode === 'dark' ? 'text-yellow-300' : mode === 'light' ? 'text-indigo-600' : 'text-indigo-500'}`}
						aria-label="Switch Theme"
					>
						{mode === 'dark' ? <Moon size={20} /> : mode === 'light' ? <Sun size={20} /> : <SunMoon size={20} />}
						<span className="mt-0.5 whitespace-nowrap">
							{mode.charAt(0).toUpperCase() + mode.slice(1)}
						</span>
					</button>
				</li>
			</ul>
		</nav>
    );
};

export default BottomNav;