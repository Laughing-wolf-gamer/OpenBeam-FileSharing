import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Upload, FolderUp, Users, Files, Home, UserPlus, User, FolderSearch, Sun, Moon, SunMoon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAuthOverlay } from '../overlays/AuthOverlay';
import { useTheme } from '../../contexts/ThemeContext';
import { Button } from '../ui/Button';
import logger from '../../utils/logger.utils';

const BottomNav = () => {
	const { user } = useAuth();
	const location = useLocation();
	const navigate = useNavigate();
	const { open } = useAuthOverlay();
	const { mode, toggleTheme } = useTheme();

    const items = [
        { to: '/', label: 'Home', icon: Home, type: 'link' },
        { to: '/upload', label: 'Upload', icon: Upload, type: 'link' },
        { to: '/folder-upload', label: 'Folder', icon: FolderUp, type: 'link' },
        { to: '/live-share', label: 'Live', icon: Users, type: 'link' },
        ...(user
            ? [
                { to: '/files', label: 'Files', icon: Files, type: 'link' },
        		{ to: '/folder-history', label: 'Folder History', icon: FolderSearch, type: 'link' },
                { label: 'Profile', icon: User, type: 'action', action: () => navigate('/profile') },
              ]
            : [
                { label: 'LogIn', icon: UserPlus, type: 'action', action: () => open('login') },
			]),
    ];
	logger.info('BottomNav Rendered with theme mode:', mode);
	return (
		<nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-gray-900/95 border-t border-gray-200 dark:border-gray-800 shadow-lg sm:hidden">
			<ul className="flex flex-nowrap overflow-x-auto no-scrollbar px-2">
				{items && items.length > 0 && items.map((item) => {
					const Icon = item.icon;
					const active = item.type === 'link' && location.pathname === item.to;
					return (
						<li
							key={item.label}
							className="flex-shrink-0 w-20"
						>
							{item.type === 'link' ? (
								<Link
									to={item.to}
									className={`flex flex-col items-center justify-center py-2 text-xs ${
										active
											? 'text-primary-600 dark:text-primary-400'
											: 'text-gray-700 dark:text-gray-300'
									}`}
									aria-label={item.label}
								>
									<Icon size={20} />
									<span className="mt-0.5 whitespace-nowrap">
										{item.label}
									</span>
								</Link>
							) : (
								<button
									type="button"
									onClick={item.action}
									className="w-full flex flex-col items-center justify-center py-2 text-xs text-gray-700 dark:text-gray-300"
									aria-label={item.label}
								>
									<Icon size={20} />
									<span className="mt-0.5 whitespace-nowrap">
										{item.label}
									</span>
								</button>
							)}
						</li>
					);
				})}
				{/* Theme Switcher Button */}
				<li className="flex-shrink-0 w-20">
					<button
						type="button"
						onClick={toggleTheme}
						className={`w-full flex flex-col items-center justify-center py-2 text-xs ${mode === 'dark' ? 'text-yellow-300' : mode === 'light' ? 'text-indigo-600' : 'text-indigo-500'}`}
						aria-label="Switch Theme"
					>
						{mode === 'dark' ? <Moon size={20} /> : mode === 'light' ? <Sun size={20} /> : <SunMoon size={20} />}
						<span className="mt-0.5 whitespace-nowrap">
							{mode.charAt(0).toUpperCase() + mode.slice(1)}
						</span>
					</button>
				</li>
			</ul>
			{/* Persistent Notification for Theme Mode */}
			<div className="fixed left-1/2 -translate-x-1/2 bottom-16 z-50 rounded-lg text-xs font-medium shadow-lg">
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
			</div>
		</nav>
    );
};

export default BottomNav;