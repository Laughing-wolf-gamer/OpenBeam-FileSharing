import React, { Fragment, useState } from 'react';
import { Button } from '../ui/Button';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Moon, Sun, Menu, X } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { useSettings } from '../../contexts/SettingContext';
import { getInitials } from '../../config';
import { LazyLoadImage } from 'react-lazy-load-image-component';
export const Header = () => {
	const { isDarkMode, toggleTheme } = useTheme();
	const { user, logout } = useAuth();
	const { Setting } = useSettings();
	const navigate = useNavigate();
	const location = useLocation();
	const [isMenuOpen, setIsMenuOpen] = useState(false);

	const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
	const closeMenu = () => setIsMenuOpen(false);

	const isActive = (path) => location.pathname === path;

	const navLinks = [
		{ path: '/', label: 'Home' },
		{ path: '/upload', label: 'Upload Files' },
		{ path: '/folder-upload', label: 'Folder' },
		...(user
			? [
					{ path: '/live-share', label: 'Real-Time' },
					{ path: '/files', label: 'Files' },
			  ]
			: []),
		{ path: '/blog', label: 'Blog' },
		{ path: '/about', label: 'About' },
	];

	return (
		<header className="bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-50">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="flex justify-between h-16">
					{/* Branding */}
					<motion.div
						
						initial={{ opacity: 0, x: -20 }}
						animate={{ opacity: 1, x: 0 }}
						transition={{ duration: 0.6, ease: "easeOut" }}
						className="flex-shrink-0 flex items-center min-w-0" 
					>
						<Link
							to="/"
							className="flex-shrink-0 flex items-center min-w-0" // ensure flex container respects width
							onClick={closeMenu}
						>
							<LazyLoadImage
								src={Setting?.branding?.logo || '/logo2.png'}
								alt="OpenBeam Logo"
								className="xl:h-10 xl:w-10 sm:h-6 sm:w-6 w-10 h-10 object-contain flex-shrink-0"
							/>
							<h1
								className="ml-2 text-sm md:text-lg xl:text-xl font-bold text-gray-900 dark:text-white text-wrap max-w-[180px] sm:max-w-[220px] md:max-w-[300px] lg:max-w-[400px]"
							>
								{Setting?.branding?.headerTitle}
							</h1>
						</Link>

						{/* Desktop Nav */}
						<nav className="hidden md:ml-6 md:flex md:space-x-8">
							{navLinks.map((link) => (
								<Link
									key={link.path}
									to={link.path}
									className="relative inline-flex items-center px-1 pt-1 text-sm font-medium group dark:text-gray-50"
								>
									{link.label}
									<motion.span
										layoutId="underline"
										className={`absolute left-0 -bottom-1 h-0.5 bg-primary-500 ${
											isActive(link.path) ? "w-full" : "w-0 group-hover:w-full"
										}`}
										transition={{ duration: 0.3 }}
									/>
								</Link>
							))}
						</nav>
					</motion.div>

					{/* Right Side */}
					<div className="flex items-center">
						{/* Theme Toggle */}
						<button
							onClick={toggleTheme}
							className="p-2 rounded-md text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:hover:text-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
							aria-label="Toggle dark mode"
						>
							{isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
						</button>

						{/* Desktop Auth */}
						<div className="hidden md:ml-4 md:flex md:items-center">
							{user ? (
								<>
									<Link
										to="/profile"
										className="text-gray-700 dark:text-white font-bold"
									>
										{getInitials(user.name || user.email)}
									</Link>
									<Button
										variant="outline"
										size="sm"
										className="ml-2"
										onClick={logout}
									>
										Logout
									</Button>
								</>
							) : (
								<Fragment>
									<Link to="/login" state={{ from: location }} replace>
										<Button variant="ghost" size="sm">
											Login
										</Button>
									</Link>
									<Link
										to="/signup"
										state={{ from: location }}
										replace
										className="ml-2"
									>
										<Button size="sm">Sign Up</Button>
									</Link>
								</Fragment>
							)}
						</div>

						{/* Mobile Menu Button */}
						<div className="flex items-center md:hidden ml-4">
							<button
								onClick={toggleMenu}
								className="p-2 rounded-md text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:hover:text-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
							>
								<span className="sr-only">
									{isMenuOpen ? 'Close menu' : 'Open menu'}
								</span>
								{isMenuOpen ? <X size={24} /> : <Menu size={24} />}
							</button>
						</div>
					</div>
				</div>
			</div>

			{/* Mobile Drawer */}
			<AnimatePresence>
				{isMenuOpen && (
					<>
						{/* Overlay */}
						<motion.div
							key="backdrop"
							initial={{ opacity: 0 }}
							animate={{ opacity: 0.5 }}
							exit={{ opacity: 0 }}
							transition={{ duration: 0.3 }}
							onClick={closeMenu}
							className="fixed inset-0 z-40 bg-black backdrop-blur-sm md:hidden"
						/>

						{/* Drawer */}
						<motion.div
							key="drawer"
							initial={{ x: '-100%' }}
							animate={{ x: 0 }}
							exit={{ x: '-100%' }}
							transition={{ type: "spring", stiffness: 300, damping: 30 }}
							className="fixed top-0 left-0 z-50 w-64 h-full bg-white dark:bg-gray-900 shadow-lg md:hidden"
						>
							{/* Header */}
							<div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
								<span className="text-lg font-bold text-gray-900 dark:text-white">
									Menu
								</span>
								<button
									onClick={closeMenu}
									className="text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white"
								>
									<X size={24} />
								</button>
							</div>

							{/* Links */}
							{/* <nav className="p-4 space-y-2">
								{navLinks.map((link) => (
									<Link
										key={link.path}
										to={link.path}
										onClick={closeMenu}
										className={`block px-3 py-2 rounded-md text-base font-medium ${
											isActive(link.path)
												? 'bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300'
												: 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
										}`}
									>
										{link.label}
									</Link>
								))}
							</nav> */}
							<motion.nav
								className="p-4 space-y-2"
								initial="hidden"
								animate="visible"
								variants={{
									hidden: { opacity: 0 },
									visible: {
										opacity: 1,
										transition: { staggerChildren: 0.1 },
									},
								}}
							>
								{navLinks.map((link) => (
									<motion.div
										key={link.path}
										variants={{
											hidden: { opacity: 0, x: -20 },
											visible: { opacity: 1, x: 0 },
										}}
									>
										<Link
											to={link.path}
											onClick={closeMenu}
											className={`block px-3 py-2 rounded-md text-base font-medium ${
												isActive(link.path)
													? 'bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300'
													: 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
											}`}
										>
											{link.label}
										</Link>
									</motion.div>
								))}
							</motion.nav>


							{/* Auth Section */}
							<div className="border-t border-gray-200 dark:border-gray-700 mt-4 px-4 py-2">
								{user ? (
									<div className="w-full space-y-2 flex flex-col">
										<Button
											variant="outline"
											size="sm"
											className="w-full text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
											onClick={() => {
												navigate('/profile');
												closeMenu();
											}}
										>
											{user.name || user.email}
										</Button>
										<Button
											onClick={() => {
												logout();
												closeMenu();
											}}
											className="w-full text-left px-3 py-2 rounded-md text-base font-medium text-gray-50 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
										>
											Logout
										</Button>
									</div>
								) : (
									<>
										<Link
											to="/login"
											state={{ from: location }}
											replace
											onClick={closeMenu}
											className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
										>
											Login
										</Link>
										<Link
											to="/signup"
											state={{ from: location }}
											replace
											onClick={closeMenu}
											className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
										>
											Sign Up
										</Link>
									</>
								)}
							</div>
						</motion.div>
					</>
				)}
			</AnimatePresence>
		</header>
	);
};
