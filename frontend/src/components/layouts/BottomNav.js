import { Link, useLocation, useNavigate } from 'react-router-dom';
import * as LucidIcons from 'lucide-react';
import { Sun, Moon, SunMoon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAuthOverlay } from '../overlays/AuthOverlay';
import { useTheme } from '../../contexts/ThemeContext';
import { Button } from '../ui/Button';
import React, { useEffect, useRef, useState } from 'react';

const BottomNav = () => {
	const listRef = useRef(null);
	const [showScrollHint, setShowScrollHint] = useState(false);
	const { user } = useAuth();
	const location = useLocation();
	const navigate = useNavigate();
	const { open } = useAuthOverlay();
	const { mode, toggleTheme } = useTheme();

    const items = [
		{ path: '/upload', label: 'Upload Files',icon: 'Upload'},
		{ path: '/folder-upload', label: 'Upload Folders',icon: 'FolderUp' },
		{ path: '/live-share', label: 'Real-Time',icon: 'Users' },
		{ path: '/blog', label: 'Blogs',icon: 'Files' },

		{ path: '/files', label: 'Files',icon: 'Files' },
		{ path: '/folder-history', label: 'Folders',icon: 'FolderSearch' },
		{ path: '/drop-zone', label: 'Drop Zone',icon: 'FileBox' },
	];
	const GetIcon = (iconName) => {
		const IconComponent = LucidIcons[iconName];
		return IconComponent ? <IconComponent size={20} /> : null;
	}
	useEffect(() => {
		const hasSeenHint = sessionStorage.getItem('bottomNavScrollHintSeen');

		if (!hasSeenHint) {
			setShowScrollHint(true);

			const timeout = setTimeout(() => {
				animateScrollHint();
				sessionStorage.setItem('bottomNavScrollHintSeen', 'true');
			}, 800);
			return () => clearTimeout(timeout);
		}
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
			z-50 bg-white/80 backdrop-blur-md dark:bg-gray-900/95 border-t border-gray-200 dark:border-gray-800 shadow-lg sm:hidden
		">
			<ul
				ref={listRef}
				className="
					flex
					flex-nowrap
					overflow-x-auto
					no-scrollbar
					px-2
					scroll-smooth
				"
			>
				{items.map((item) => {
					
					const active = location.pathname === item.path;
					return (
						<li
							key={item.label}
							className="flex-shrink-0 w-20"
						>
							<Link 
								to={item.path}
								className={`flex flex-col items-center transition active:scale-95 justify-center py-2 text-xs  ${
									active
										? 'text-primary-600 dark:text-primary-400'
										: 'text-gray-700 dark:text-gray-300'
								}`}
								aria-label={item.label}
								title={item.label}
							>
								{GetIcon(item.icon)}
								<span className="mt-0.5 whitespace-nowrap">
									{item.label}
								</span>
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
			{showScrollHint && (
				<div className="
					pointer-events-none
					absolute
					right-2
					bottom-12
					animate-pulse
					text-xs
					text-gray-500
				">
					Swipe →
				</div>
			)}
			{/* <div className="fixed left-1/2 -translate-x-1/2 bottom-16 z-50 rounded-lg text-xs font-medium shadow-lg">
				<Button
					variant='primary'
					type="button"
					onClick={toggleTheme}
					className={`w-full flex items-center justify-center gap-2 text-xs ${mode === 'dark' ? 'text-yellow-300' : mode === 'light' ? 'text-white' : 'text-white'}`}
					aria-label="Switch Theme"
				>
					{mode === 'dark' ? <Moon size={20} /> : mode === 'light' ? <Sun size={20} /> : <SunMoon size={20} />}
					<span className="mt-0.5 whitespace-nowrap">
						{mode.charAt(0).toUpperCase() + mode.slice(1)}
					</span>
				</Button>
			</div> */}
		</nav>
    );
};

export default BottomNav;