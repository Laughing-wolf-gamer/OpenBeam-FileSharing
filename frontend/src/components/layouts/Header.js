import React, { Fragment, useState } from 'react';
import { Button } from '../ui/Button';
import { Link, useLocation } from 'react-router-dom';
import { Moon, Sun, Menu, X, FileUp } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { useSettings } from '../../contexts/SettingContext';
import { getInitials } from '../../config';
import { LazyLoadImage } from 'react-lazy-load-image-component';

export const Header = () => {
	const { isDarkMode, toggleTheme } = useTheme();
	const { user, logout } = useAuth();
	const{Setting} = useSettings()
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
			]
			: []),
		{ path: '/blog', label: 'Blog' },
		{ path: '/about', label: 'About' },
	];

	return (
		<header className="bg-white dark:bg-gray-800 shadow-sm">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="flex justify-between h-16">
					<div className="flex items-center">
						<Link to="/" className="flex-shrink-0 flex-1 flex items-center text-start" onClick={closeMenu}>
							{
								Setting?.branding?.logo ? (
									<LazyLoadImage
										src={Setting?.branding?.logo || "/logo2.png"}
										alt="OpenBeam Logo"
										className="xl:h-10 xl:w-10 sm:h-6 sm:w-6 w-10 h-10 object-contain"
									/>
								):(
									<FileUp className="xl:h-8 xl:w-8 sm:h-6 sm:w-6 w-10 h-10 text-primary-600 dark:text-primary-400" />
								)
							}
							
							<h1 className="ml-2 text-sm md:text-lg xl:text-xl font-bold text-wrap text-gray-900 dark:text-white">{Setting?.branding?.headerTitle}</h1>
						</Link>

						{/* Desktop Navigation */}
						<nav className="hidden md:ml-6 md:flex md:space-x-8">
							{navLinks.map((link) => (
								<Link
									key={link.path}
									to={link.path}
									className={`inline-flex items-center text-center px-1 pt-1 border-b-2 text-sm font-medium ${
										isActive(link.path)
											? 'border-primary-500 text-gray-900 dark:text-white'
											: 'border-transparent text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600'
									}`}
								>
									{link.label}
								</Link>
							))}
						</nav>
					</div>

					<div className="flex items-center">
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
									<Link to="/profile" className='text-gray-700 dark:text-white font-bold'>
										{getInitials(user.name || user.email)}
									</Link>
									<Button variant="outline" size="sm" className="ml-2" onClick={logout}>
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
									<Link to="/signup" state={{ from: location }} replace className="ml-2">
										<Button size="sm">Sign Up</Button>
									</Link>
								</Fragment>
							)}
						</div>

						{/* Mobile menu button */}
						<div className="flex items-center md:hidden ml-4">
							<button
								onClick={toggleMenu}
								className="p-2 rounded-md text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:hover:text-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
								aria-expanded={isMenuOpen}
							>
								<span className="sr-only">{isMenuOpen ? 'Close menu' : 'Open menu'}</span>
								{isMenuOpen ? <X size={24} /> : <Menu size={24} />}
							</button>
						</div>
					</div>
				</div>
			</div>

			<AnimatePresence>
				{isMenuOpen && (
					<>
						{/* Blurred Background Overlay */}
						<motion.div
							key="backdrop"
							initial={{ opacity: 0 }}
							animate={{ opacity: 0.5 }}
							exit={{ opacity: 0 }}
							transition={{ duration: 0.3 }}
							onClick={closeMenu}
							className="fixed inset-0 z-40 bg-black backdrop-blur-sm md:hidden"
						/>

						{/* Side Drawer */}
						<motion.div
							key="drawer"
							initial={{ x: '-100%' }}
							animate={{ x: 0 }}
							exit={{ x: '-100%' }}
							transition={{ duration: 0.3, ease: 'easeInOut' }}
							className="fixed top-0 left-0 z-50 w-64 h-full bg-white dark:bg-gray-900 shadow-lg md:hidden"
						>
							<div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
								<span className="text-lg font-bold text-gray-900 dark:text-white">Menu</span>
								<button
									onClick={closeMenu}
									className="text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white"
								>
									<X size={24} />
								</button>
							</div>

							<nav className="p-4 space-y-2">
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
							</nav>

							<div className="border-t border-gray-200 dark:border-gray-700 mt-4 p-4">
								{user ? (
									<>
										<Link
											to="/profile"
											onClick={closeMenu}
											className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
										>
											<Button
												variant="outline"
												size="sm"
												className="ml-2"
												onClick={logout}
											>
												{user.name || user.email}
											</Button>
										</Link>
										<Button
											onClick={() => {
												logout();
												closeMenu();
											}}
											className="w-full text-left px-3 py-2 rounded-md text-base font-medium text-gray-200 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
										>
											Logout
										</Button>
									</>
								) : (
									<>
										<Link
											to="/login"
											state={{ from: location }} replace
											onClick={closeMenu}
											className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
										>
											Login
										</Link>
										<Link
											to="/signup"
											state={{ from: location }} replace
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
