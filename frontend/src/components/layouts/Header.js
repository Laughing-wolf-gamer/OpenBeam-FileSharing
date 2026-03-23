import { Fragment, useState } from 'react';
import { Button } from '../ui/Button';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Moon, Sun, Menu, X, SunMoon } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { useSettings } from '../../contexts/SettingContext';
import { getInitials, openSocial } from '../../config';
import { useAuthOverlay } from '../overlays/AuthOverlay';
import logger from '../../utils/logger.utils';
import { QRCodeScannerModal } from '../QRCodeScannerModal';
import { useToast } from '../../contexts/ToastingContext';
import { isBrowser } from '../../utils/browser';


export const Header = () => {
	const {toast} = useToast();
	const [qrOpen, setQrOpen] = useState(false);
	const { open } = useAuthOverlay();
	const { isDarkMode,mode, toggleTheme,setThemeMode, modes } = useTheme();
	const { user, logout } = useAuth();
	const { Setting } = useSettings();
	const navigate = useNavigate();
	const location = useLocation();
	const [isMenuOpen, setIsMenuOpen] = useState(false);
	const [profileMenuOpen, setProfileMenuOpen] = useState(false);
	const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

	const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
	const closeMenu = () => setIsMenuOpen(false);

	const isActive = (path) => location.pathname === path;

	const navLinks = [
		{ path: '/upload', label: 'Upload Files' },
		{ path: '/folder-upload', label: 'Upload Folders' },
		{ path: '/live-share', label: 'Real-Time' },
		...(user
			? [
				{ path: '/files', label: 'Files' },
				{ path: '/drop-zone', label: 'Drop Zone' },
			]
		: [])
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
							className="flex-shrink-0 flex items-center min-w-0"
							onClick={closeMenu}
						>
							<img
								src={Setting?.branding?.logo || '/logo2.webp'}
								alt="OpenBeam Logo"
								width="40"
								height="40"
								loading="eager"
								fetchpriority="high"
							/>

							<h1
								className="ml-2 text-sm md:text-lg xl:text-xl font-bold text-gray-900 dark:text-white text-wrap max-w-[180px] sm:max-w-[220px] md:max-w-[300px] lg:max-w-[400px]"
							>
								{Setting?.branding?.headerTitle}
							</h1>
						</Link>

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

					<div className="flex items-center">
						<div className="lg:flex hidden space-x-4 md:space-x-6">
							{
								Setting?.seo?.linkedin && (
									<button onClick={()=> openSocial("linkedin", Setting.seo.linkedin)} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
										<span className="sr-only">LinkedIn</span>
										<svg
											xmlns="http://www.w3.org/2000/svg"
											width="20"
											height="20"
											viewBox="0 0 24 24"
											fill="none"
											stroke="currentColor"
											strokeWidth="2"
											strokeLinecap="round"
											strokeLinejoin="round"
											className="lucide lucide-linkedin"
										><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>
									</button>
								)
							}
							{
								Setting?.seo?.github && (
									<button onClick={()=> openSocial("github", Setting.seo.github)} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
										<span className="sr-only">GitHub</span>
										<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-github-icon lucide-github"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>
									</button>
								)
							}
							{
								Setting?.seo?.twitter && (
									<button onClick={()=> openSocial("twitter", Setting.seo.twitter)} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
										<span className="sr-only">X</span>
										<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-twitter-icon lucide-twitter"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"/></svg>
									</button>
								)
							}
							{
								Setting?.seo?.instagram && (
									<button onClick={()=> openSocial("instagram", Setting.seo.instagram)} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
										<span className="sr-only">Instagram</span>
										<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-instagram-icon lucide-instagram"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
									</button>
								)
							}
							{
								Setting?.seo?.facebook && (
									<button onClick={()=> openSocial("facebook", Setting.seo.facebook)} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
										<span className="sr-only">Facebook</span>
										<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-facebook-icon lucide-facebook"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v10h4V14h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
									</button>
								)
							}
							

							{
								Setting?.seo?.reddit && (
									<button onClick={()=> openSocial("reddit", Setting.seo.reddit)} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
										<span className="sr-only">Reddit</span>
										<svg
											xmlns="http://www.w3.org/2000/svg"
											viewBox="0 0 24 24"
											width="20"
											height="20"
											fill="none"
											stroke="currentColor"
											stroke-width="2"
											stroke-linecap="round"
											stroke-linejoin="round"
										>
											<circle cx="12" cy="12" r="10"/>
											<circle cx="18.5" cy="6.5" r="1.3"/>
											<path d="M14 9l3.2-1"/>
											<circle cx="9" cy="12" r="1.2"/>
											<circle cx="15" cy="12" r="1.2"/>
											<path d="M8.5 15c1 .9 2.3 1.5 3.5 1.5s2.5-.6 3.5-1.5"/>
										</svg>
									</button>
								)
							}							
						</div>
						<div className="hidden md:ml-4 lg:flex md:items-center gap-2">
							<button
								onClick={toggleTheme}
								className="p-2 rounded-md text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:hover:text-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
								aria-label="Toggle dark mode"
							>
								{
									mode === 'system' ? (
										<SunMoon size={20} />
									) : (
										<>
											{isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
										</>
									)

								}
								
							</button>
							<button 
								className="md:flex items-center gap-2 px-6 hidden py-2 rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold shadow-lg hover:scale-105 hover:bg-gradient-to-r hover:from-indigo-600 hover:to-blue-500 transition-transform duration-150"
								onClick={() => setQrOpen(true)}>
								<span>
									{/* QR icon (Heroicons or similar) */}
									<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
										<rect x="3" y="3" width="5" height="5" stroke="currentColor" strokeWidth="2" rx="1"/>
										<rect x="16" y="3" width="5" height="5" stroke="currentColor" strokeWidth="2" rx="1"/>
										<rect x="3" y="16" width="5" height="5" stroke="currentColor" strokeWidth="2" rx="1"/>
										<path d="M16 16h5v5h-5z" stroke="currentColor" strokeWidth="2" rx="1"/>
										<path d="M10 10h4v4h-4z" stroke="currentColor" strokeWidth="2" rx="1"/>
									</svg>
								</span>
							</button>
							{user ? (
								<>
									<button
										type="button"
										onClick={() => setProfileMenuOpen((v) => !v)}
										className="text-gray-700 dark:text-white font-bold border border-gray-300 dark:border-gray-600 rounded-full h-10 w-10 flex items-center justify-center bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600"
										aria-haspopup="menu"
										aria-expanded={profileMenuOpen}
										title="Profile menu"
									>
										{getInitials(user?.name || user?.email)}
									</button>

									{profileMenuOpen && (
										<div
											className="absolute right-4 top-14 w-48 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg z-50"
											role="menu"
										>
											<Button
												variant="ghost"
												className="w-full text-left px-3 font-bold py-2 text-sm dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
												onClick={() => { navigate('/profile'); setProfileMenuOpen(false); }}
											>
												Profile
											</Button>
											<Button
												variant="ghost"
												className="w-full text-left px-3 py-2 text-sm font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
												onClick={() => { setProfileMenuOpen(false); setShowLogoutConfirm(true); }}
											>
												Logout
											</Button>
										</div>
									)}

									{showLogoutConfirm && (
										<div className="fixed inset-0 z-[1000]">
											<div className="absolute inset-0 bg-black/50" onClick={() => setShowLogoutConfirm(false)} />
											<div className="absolute inset-0 flex items-center justify-center p-4">
												<div className="w-full max-w-sm rounded-lg bg-white dark:bg-gray-800 shadow-xl p-4">
													<h2 className="text-lg font-semibold text-gray-900 dark:text-white">Confirm logout</h2>
													<p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
														You are about to log out. Unsaved changes may be lost.
													</p>
													<div className="mt-4 flex justify-end gap-2">
														<Button variant="outline" onClick={() => setShowLogoutConfirm(false)}>
															Cancel
														</Button>
														<Button
															variant="danger"
															onClick={() => { setShowLogoutConfirm(false); logout(); }}
														>
															Logout
														</Button>
													</div>
												</div>
											</div>
										</div>
									)}
								</>
							) : (
								<>
									<button onClick={() => open('login')}>
										<Button variant="ghost" size="sm">
											Login
										</Button>
									</button>
									<button onClick={() => open('signup')} className="ml-2">
										<Button size="sm">Start Sharing</Button>
									</button>
								</>
							)}
						</div>
						
						<div className="flex items-center lg:hidden ml-4">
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

			<AnimatePresence>
				{isMenuOpen && (
					<>
						<motion.div
							key="backdrop"
							initial={{ opacity: 0 }}
							animate={{ opacity: 0.5 }}
							exit={{ opacity: 0 }}
							transition={{ duration: 0.3 }}
							onClick={closeMenu}
							className="fixed inset-0 z-40 bg-black backdrop-blur-sm lg:hidden"
						/>

						<motion.div
							key="drawer"
							initial={{ y: '100%' }}
							animate={{ y: 0 }}
							exit={{ y: '100%' }}
							transition={{ type: 'spring', stiffness: 300, damping: 30 }}
							className="fixed bottom-0 left-0 right-0 z-50 w-full max-h-[75vh] bg-white dark:bg-gray-900 shadow-lg lg:hidden rounded-t-2xl overflow-y-auto"
						>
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

							<div className="flex flex-col">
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
												hidden: { opacity: 0, y: 10 },
												visible: { opacity: 1, y: 0 },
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

								<div className="border-t border-gray-200 dark:border-gray-700 mt-2 px-4 py-3 w-full">
									<div className="w-full space-y-2 flex flex-col text-center items-center">
										<div className="space-y-4 w-full flex flex-col items-center">
											<div className="w-full">
												<select
													value={mode}
													onChange={(e) => setThemeMode(e.target.value)}
													className="w-full py-2 px-2 rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
													aria-label="Select theme mode"
												>
													{modes.map((m) => (
														<option key={m} value={m}>
															{m[0].toUpperCase() + m.slice(1)}
														</option>
													))}
												</select>
												<p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
													System follows your OS/browser preference automatically.
												</p>
											</div>

											<Button
												variant="outline"
												fullWidth
												onClick={toggleTheme}
												leftIcon={
													mode === 'system' ? (
														<SunMoon size={20} />
													) : (
														<>
															{isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
														</>
													)
												}
											>

												Switch to {mode === 'system' ? 'System' : isDarkMode ? 'Light' : 'Dark'} Mode
											</Button>
											
										</div>

										{user ? (
											<>
												<Button
													variant="outline"
													size="sm"
													className="w-full text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
													onClick={() => {
														navigate('/profile');
														closeMenu();
													}}
												>
													{user.name || user.email}
												</Button>
												<Button
													variant="primary"
													onClick={() => {
														logout();
														closeMenu();
													}}
													className="w-full text-left px-3 py-2 rounded-md text-base font-medium"
												>
													Logout
												</Button>
											</>
										) : (
											<>
												<Button
													variant="ghost"
													replace
													onClick={() => (closeMenu?.(), open('login'))}
													className="block px-3 py-2 text-center rounded-md text-base font-medium w-full"
												>
													Login
												</Button>
												<Button
													replace
													onClick={() => (closeMenu?.(), open('signup'))}
													className="block px-3 py-2 rounded-md text-base font-medium w-full"
												>
													Sign Up
												</Button>
											</>
										)}
									</div>
								</div>

								<div className="px-4 pt-3">
									<div className="grid grid-cols-3 gap-3">
										{Setting?.seo?.linkedin && (
											<button
												onClick={() => openSocial('linkedin', Setting.seo.linkedin)}
												className="flex items-center justify-center h-10 rounded-md border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
												title="LinkedIn"
											>
												<span className="sr-only">LinkedIn</span>
												<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>
											</button>
										)}
										{Setting?.seo?.github && (
											<button
												onClick={() => openSocial('github', Setting.seo.github)}
												className="flex items-center justify-center h-10 rounded-md border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
												title="GitHub"
											>
												<span className="sr-only">GitHub</span>
												<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>
											</button>
										)}
										{Setting?.seo?.twitter && (
											<button
												onClick={() => openSocial('twitter', Setting.seo.twitter)}
												className="flex items-center justify-center h-10 rounded-md border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
												title="X"
											>
												<span className="sr-only">X</span>
												<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"/></svg>
											</button>
										)}
										{Setting?.seo?.instagram && (
											<button
												onClick={() => openSocial('instagram', Setting.seo.instagram)}
												className="flex items-center justify-center h-10 rounded-md border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
												title="Instagram"
											>
												<span className="sr-only">Instagram</span>
												<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
											</button>
										)}
										{Setting?.seo?.facebook && (
											<button
												onClick={() => openSocial('facebook', Setting.seo.facebook)}
												className="flex items-center justify-center h-10 rounded-md border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
												title="Facebook"
											>
												<span className="sr-only">Facebook</span>
												<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v10h4V14h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
											</button>
										)}
										{Setting?.seo?.reddit && (
											<button
												onClick={() => openSocial('reddit', Setting.seo.reddit)}
												className="flex items-center justify-center h-10 rounded-md border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
												title="Reddit"
											>
												<span className="sr-only">Reddit</span>
												<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><circle cx="18.5" cy="6.5" r="1.3"/><path d="M14 9l3.2-1"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><path d="M8.5 15c1 .9 2.3 1.5 3.5 1.5s2.5-.6 3.5-1.5"/></svg>
											</button>
										)}
									</div>
								</div>

								{/* Footer with copyright */}
								<div className="mt-auto px-4 py-4 border-t border-gray-200 dark:border-gray-700">
									<p className="text-xs text-gray-600 dark:text-gray-400">
										{Setting?.branding?.copyright || '© 2025 OpenBeam. All rights reserved.'}
									</p>
									<div className="mt-2 flex gap-3 text-xs">
										<a href="/terms" target="_blank" onClick={closeMenu} className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white">
											Terms
										</a>
										<a href="/privacy" target="_blank" onClick={closeMenu} className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white">
											Privacy
										</a>
										<a href="/contact" target="_blank" onClick={closeMenu} className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white">
											Contact
										</a>
									</div>
								</div>
							</div>
						</motion.div>
					</>
				)}
			</AnimatePresence>
			<QRCodeScannerModal
				open={qrOpen}
				onClose={() => setQrOpen(false)}
				onScan={data => {
					logger.info("Scanned QR code:", data);
					if (data) {
						/* const proceed = window.confirm(`QR Code detected: "${data}". Do you want to proceed?`);
						if (proceed) {
							logger.info("Navigating to live share session with ID:", data);
							window.open(data, '_blank');
							setQrOpen(false);
						} else {
							logger.info("User cancelled QR code action.");
							setQrOpen(false);
						} */
						if(isBrowser){
							window.open(data, '_blank');
						}
					} else {
						logger.error("Invalid QR code scanned:", data);
						toast('warning', "Invalid QR code. Please scan a valid OpenBeam live share QR code.");
					}
				}}
			/>
		</header>
	);
};
