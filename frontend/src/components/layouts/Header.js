import { useEffect, useMemo, useState } from 'react';
import { Button } from '../ui/Button';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Moon, Sun, Menu, X, SunMoon, QrCodeIcon, ChevronDown, ChevronRight } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { useSettings } from '../../contexts/SettingContext';
import { getInitials, openSocial } from '../../config';
import { useAuthOverlay } from '../overlays/AuthOverlay';
import logger from '../../utils/logger.utils';
import { QRCodeScannerModal } from '../QRCodeScannerModal';
import { isBrowser } from '../../utils/browser';
import { useToast } from '../../hooks/use-toast';
import { useSelector } from 'react-redux';
import { getVisitedPages, markPageVisited } from '../../utils/visitedPages';
import axiosInstance from '../../utils/axiosInstance';

const DEFAULT_TITLE = "OpenBeam - Share Up to 100 GB";
const DEFAULT_LOGO = '/logo2.webp';

const Header = () => {
	const { user,isLoading, logout } = useAuth();
	const{
		uploadedFileCount,
		uploadedFolderCount,
		dropZoneFileCount,
		recentUploadsCount
	} = useMemo(()=>{
		if(isLoading || !user) return {};
		return {
			uploadedFileCount: user.uploadedFileCount || 0,
			uploadedFolderCount: user.uploadedFolderCount || 0,
			dropZoneFileCount: user.dropZoneFileCount || 0,
			recentUploadsCount: user.recentUploadsCount || 0,
		}
	},[user])
	const [activeDropdown, setActiveDropdown] = useState(null);
	const hasRecentUploads = recentUploadsCount > 0;
	const hasFiles =(uploadedFileCount > 0 || uploadedFolderCount > 0 || dropZoneFileCount > 0);
	const {toast} = useToast();
	const[searchParams] = useSearchParams();
	const { open } = useAuthOverlay();
	const { isDarkMode,mode, toggleTheme,setThemeMode, modes } = useTheme();
	const { Setting } = useSettings();
	const navigate = useNavigate();
	const location = useLocation();
	useEffect(() => {
		markPageVisited(location.pathname);
	}, [location.pathname]);

	const visitedPages = useMemo(() => getVisitedPages(), [location.pathname]);
	const isUnvisited = useMemo(
		() => (path) => !visitedPages.has(path),
		[visitedPages]
	);
	const groupHasUnvisited = useMemo(
		() => (group) => Array.isArray(group?.items) && group.items.some((it) => isUnvisited(it.path)),
		[isUnvisited]
	);
	const [openSections, setOpenSections] = useState({});

	const toggleSection = (label) => {
		setOpenSections((prev) => ({
			...prev,
			[label]: !prev[label],
		}));
	};
	
	const NewBadge = () => (
		<span
			className="
				inline-flex
				items-center
				justify-center
				px-1.5
				py-0.5
				rounded-full
				bg-red-500
				text-white
				text-[9px]
				font-bold
				leading-none
				animate-pulse
				flex-shrink-0
			"
		>
			NEW
		</span>
	);
	const [isMenuOpen, setIsMenuOpen] = useState(false);
	const [profileMenuOpen, setProfileMenuOpen] = useState(false);
	const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
	const [tokenSummary, setTokenSummary] = useState(null);

	const displayedTokenBalance = useMemo(() => {
		const fromRoute = Number(tokenSummary?.tokenBalance);
		if (Number.isFinite(fromRoute)) return Math.max(0, fromRoute);
		const fromUser = Number(user?.tokenBalance);
		if (Number.isFinite(fromUser)) return Math.max(0, fromUser);
		return 0;
	}, [tokenSummary?.tokenBalance, user?.tokenBalance]);

	useEffect(() => {
		if (!user?._id) {
			setTokenSummary(null);
			return;
		}

		let isMounted = true;

		const fetchTokenSummary = async () => {
			try {
				const response = await axiosInstance.get('/auth/tokens');
				if (!isMounted) return;
				const nextData = response?.data?.data;
				if (nextData && typeof nextData === 'object') {
					setTokenSummary(nextData);
				}
			} catch (error) {
				logger.warn('Failed to fetch token summary for header', error);
			}
		};

		fetchTokenSummary();
		const intervalId = setInterval(fetchTokenSummary, 30000);

		const onFocus = () => {
			fetchTokenSummary();
		};

		if (isBrowser) {
			window.addEventListener('focus', onFocus);
		}

		return () => {
			isMounted = false;
			clearInterval(intervalId);
			if (isBrowser) {
				window.removeEventListener('focus', onFocus);
			}
		};
	}, [user?._id]);

	const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
	const closeMenu = () => setIsMenuOpen(false);

	const isActive = useMemo(() => (path) => location.pathname === path, [location.pathname]);

	const title = Setting?.branding?.headerTitle || DEFAULT_TITLE;
	const logo = Setting?.branding?.logo || DEFAULT_LOGO;
	const qrOpen = useMemo(()=>{
		return searchParams.get('qr');
	},[searchParams])
	const toggleQrScanner = () => {
		const param = new URLSearchParams(searchParams);
		if(qrOpen){
			param.delete('qr');
		}else{
			param.set('qr', 'true');
		}
		navigate(`?${param.toString()}`, { replace: true });
	}
	
	const navLinks = [
		{ path: '/pricing', label: 'Pricing' },
		{ path: '/upload', label: 'Upload Files' },
		{ path: '/folder-upload', label: 'Upload Folders' },
		{ path: '/live-share', label: 'Real-Time' },
		{ path: '/blog', label: 'Blogs' },

		{ path: '/files', label: 'Files' },
		{ path: '/folder-history', label: 'Folders' },
		{ path: '/drop-zone', label: 'Drop Zone' },
	];
	const navGroups = [
		{ path: "/pricing", label: "Pricing" },
		{
			label: "Upload",
			items: [
				{ path: "/workspace", label: "Openbeam Workspace" },
				{ path: "/upload", label: "Upload Files" },
				{ path: "/folder-upload", label: "Upload Folders" },
				{ path: "/drop-zone", label: "Drop Zone" }
			]
		},
		{
			label: "Live",
			path: "/live-share"
		},
		{
			label: "Resources",
			items: [
				{ path: "/blog", label: "Blogs" },
				{ path: "/files", label: "Files" },
				{ path: "/folder-history", label: "Folders" }
			]
		},
		{
			label: "Company",
			items: [
				{ path: "/about", label: "About Us" },
				{ path: "/privacy-policy", label: "Privacy Policy" },
				{ path: "/terms-of-service", label: "Terms of Service" },
				{ path: "/contact", label: "Contact" }
			]
		}
	];
	return (
		<header className="bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-50">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="flex items-center justify-between h-16">

					<div className="flex items-center gap-6 min-w-0">
						<div
							className="flex items-center gap-2 min-w-0"
						>
							<Link to="/" onClick={closeMenu} className="flex items-center gap-2">
								<img
									src={logo}
									alt="OpenBeam Logo"
									width="144"
									height="36"
									loading="eager"
									fetchpriority="high"
									decoding="async"
									className="h-9 w-auto object-contain"
								/>
								<p className="text-sm md:text-lg font-bold max-w-[180px] md:max-w-[300px] text-gray-900 dark:text-white">
									{title}
								</p>
							</Link>
						</div>
						<nav className="hidden lg:flex items-center gap-6 relative">

							{navGroups.map((group, index) => {
								if (group.path) {
									return (
										<Link
											key={index}
											to={group.path}
											className="
												text-sm
												font-medium
												text-gray-600
												dark:text-gray-300
												hover:text-gray-900
												dark:hover:text-white
												transition-colors
											"
										>
											<span className="inline-flex items-center gap-2">
												{group.label}
												{isUnvisited(group.path) ? <NewBadge /> : null}
											</span>
										</Link>
									);
								}

								return (
									<div
										key={index}
										className="relative group"
									>
										<button
											className="
												flex
												items-center
												gap-1
												text-sm
												font-medium
												text-gray-600
												dark:text-gray-300
												hover:text-gray-900
												dark:hover:text-white
												transition-colors
											"
										>
												{group.label}
											<span className="text-xs">▼</span>
											<span className="inline-flex items-center gap-2">
													{groupHasUnvisited(group) ? <NewBadge /> : null}
												{
													group.items.some(item => item.path === '/files') && hasFiles ? (
														<span
														className="h-2 w-2 rounded-full bg-primary-500"
														aria-hidden="true"
													/>
													) : null
												}
												{
													group.items.some(item => item.path === '/upload') && hasRecentUploads ? (
														<span
															className="h-2 w-2 rounded-full bg-primary-500"
															aria-hidden="true"
														/>
													) : null
												}
											</span>
										</button>
										<div
											className="
												absolute
												left-0
												top-10
												min-w-[220px]

												bg-white
												dark:bg-gray-900

												border
												border-gray-200
												dark:border-gray-700

												rounded-xl
												shadow-md

												p-2
												z-50

												opacity-0
												invisible
												translate-y-1

												group-hover:opacity-100
												group-hover:visible
												group-hover:translate-y-0

												transition-all
												duration-150

												will-change-transform
											"
										>

											{group.items.map((item) => (
												<Link
													key={item.path}
													to={item.path}
													title={item.label}
													className="
														block
														px-4
														py-2
														rounded-lg
														text-sm

														text-gray-700
														dark:text-gray-300

														hover:bg-gray-100
														dark:hover:bg-gray-800

														transition-colors
													"
												>
														<span className="inline-flex items-center gap-2">
															{item.label}
															{isUnvisited(item.path) ? (
																<NewBadge />
															) : null}
															{item.path === '/files' && hasFiles ? (
																<span
																	className="h-2 w-2 rounded-full bg-primary-500"
																	aria-hidden="true"
																/>
															) : null}
															{
																item.path === '/upload' && hasRecentUploads ? (
																	<span
																		className="h-2 w-2 rounded-full bg-primary-500"
																		aria-hidden="true"
																	/>
																) : null
															}
															<span className="sr-only">
																{item.path === '/files' && hasFiles ? ' (has files)' : ''}
																{item.path === '/upload' && hasRecentUploads ? ' (has recent uploads)' : ''}
																{isUnvisited(item.path) ? <NewBadge /> : null}
															</span>
														</span>
												</Link>
											))}

										</div>

									</div>
								);
							})}
							</nav>
						</div>

					<div className="flex items-center gap-3">
						<div className="hidden lg:flex items-center gap-2">
							{Object.entries({
								linkedin: Setting?.seo?.linkedin,
								github: Setting?.seo?.github,
								twitter: Setting?.seo?.twitter,
								instagram: Setting?.seo?.instagram,
								facebook: Setting?.seo?.facebook,
								reddit: Setting?.seo?.reddit,
							}).map(([key, url]) =>
								url ? (
									<button
										key={key}
										onClick={() => openSocial(key, url)}
										className="p-2 rounded-full text-gray-500 hover:text-black dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition"
									>
										
										{key === 'linkedin' && (
											<>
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
												</>
											)
										}
										{
											key === 'github' && (
												<>
													<span className="sr-only">GitHub</span>
													<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-github-icon lucide-github"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>
												</>
											)
										}
										{
											key === 'twitter' && (
												<>
													<span className="sr-only">X</span>
													<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-twitter-icon lucide-twitter"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"/></svg>
												</>
											)
										}
										{
											key === 'instagram' && (
												<>
													<span className="sr-only">Instagram</span>
													<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-instagram-icon lucide-instagram"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
												</>
											)
										}
										{
											key === 'facebook' && (
												<>
													<span className="sr-only">Facebook</span>
													<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-facebook-icon lucide-facebook"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v10h4V14h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
												</>
											)
										}
									</button>
								) : null
							)}
						</div>

						{/* Theme */}
						<button
							onClick={toggleTheme}
							aria-label="Toggle theme"
							className={`p-2 rounded-full hidden lg:block hover:bg-gray-100 dark:hover:bg-gray-800 transition ${mode === 'dark' ? 'text-white' : mode === 'light' ? 'text-gray-700' : 'text-yellow-300'}`}
						>
							{mode === 'dark' ? <Moon size={20} /> : mode === 'light' ? <Sun size={20} /> : <SunMoon size={20} />}
						</button>
						<button
							onClick={() => toggleQrScanner()}
							className="p-2 rounded-full hidden lg:block bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-md hover:shadow-lg active:scale-95 transition"
						>
							<QrCodeIcon />
						</button>

						{user ? (
							<div className="hidden md:flex items-center gap-2">
								<button
									onClick={() => navigate('/pricing#token-packs')}
									className="
										group
										flex
										items-center
										gap-3
										pl-3
										pr-2
										py-1.5
										rounded-full

										bg-gradient-to-r
										from-amber-100
										to-green-50

										dark:from-green-900/30
										dark:to-amber-900/20

										border
										border-green-200
										dark:border-green-700/40

										hover:scale-[1.02]
										hover:shadow-md

										transition-all
									"
								>
									<div
										className="
											h-7
											w-7
											rounded-full
											bg-green-400
											text-green-900

											flex
											items-center
											justify-center

											text-xs
											font-bold
											shadow-sm
										"
									>
										◎
									</div>

									<div className="flex flex-col items-start leading-none">
										<span
											className="
												text-[10px]
												font-medium
												uppercase
												tracking-wide
												text-green-700
												dark:text-green-300
											"
										>
											Tokens
										</span>

										<span
											className="
												text-sm
												font-bold
												text-gray-900
												dark:text-white
												max-w-[90px]
												truncate
											"
										>
											{Intl.NumberFormat().format(displayedTokenBalance)}
										</span>
									</div>

									<div
										className="
											ml-1
											px-2
											py-1
											rounded-full

											bg-white/70
											dark:bg-black/20

											text-[11px]
											font-semibold

											text-green-800
											dark:text-green-200

											group-hover:bg-white
											dark:group-hover:bg-black/30

											transition
										"
									>
										Recharge
									</div>
								</button>
							</div>
						) : null}

						{user || isLoading ? (
							<div className="relative">
								<button
									onClick={() => setProfileMenuOpen(v => !v)}
									className="h-9 w-9 rounded-full bg-gray-200 dark:bg-gray-700 dark:text-slate-50 p-1 flex items-center justify-center text-sm font-bold hover:ring-2 hover:ring-primary-500"
								>
									{
										user?.profileImage ? <img src={
											user.profileImage
										}
											onError={(err)=>{
												logger.error('Error loading profile image:', err);	
											}} 
											alt="Profile" 
											className="h-full w-full rounded-full object-cover" 
										/>:(
											<>{getInitials(user?.name || user?.email)}</>
										)
									}
								</button>

								{profileMenuOpen && (
									<div className="absolute right-0 top-12 w-48 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden">
										<button
											onClick={() => {
												navigate('/profile');
												setProfileMenuOpen(false);
											}}
											className="w-full px-4 py-2 text-sm dark:text-slate-50 hover:bg-gray-100 dark:hover:bg-gray-800 text-left"
										>
											Profile
										</button>

										<button
											onClick={() => {
												setProfileMenuOpen(false);
												setShowLogoutConfirm(true);
											}}
											className="w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 text-left"
										>
											Logout
										</button>
									</div>
								)}
							</div>
						) : (
							<div className="hidden lg:flex items-center gap-2">
								<Button variant="ghost" size="sm" onClick={() => open('login')}>
									Login
								</Button>
								<Button size="sm" className="rounded-full px-5" onClick={() => open('signup')}>
									Start Sharing
								</Button>
							</div>
						)}

						{/* Mobile Menu */}
						<div className="lg:hidden ml-2">
							<button
								onClick={toggleMenu}
								className="p-2 rounded-md text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
							>
								{isMenuOpen ? <X size={22} /> : <Menu size={22} />}
							</button>
						</div>
					</div>
				</div>
			</div>

			<AnimatePresence>
				{isMenuOpen && (
					<>
						<div
							onClick={closeMenu}
							className="
								fixed inset-0 z-40
								bg-black/50
								backdrop-blur-sm
								lg:hidden

								opacity-100
								transition-opacity
								duration-300
							"
							/>

							{/* Drawer */}
							<div
							className={`
								fixed
								bottom-0
								left-0
								right-0
								z-50
								w-full
								max-h-[75vh]

								bg-white
								dark:bg-gray-900

								shadow-lg
								rounded-t-2xl
								overflow-y-auto

								lg:hidden

								transform
								translate-y-0
								transition-transform
								duration-300
								ease-out
							`}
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
									{navGroups.map((group, index) => (
										<motion.div
											key={group.label || group.path || index}
											variants={{
												hidden: { opacity: 0, y: 10 },
												visible: { opacity: 1, y: 0 },
											}}
										>
											{/* Direct Link */}
											{group.path && !group.items ? (
												<Link
													to={group.path}
													onClick={closeMenu}
													className={`block px-3 py-2 rounded-md text-base font-medium ${
														isActive(group.path)
															? "bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300"
															: "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
													}`}
												>
													<span className="inline-flex items-center gap-2">
														{group.label}
														{isUnvisited(group.path) && <NewBadge />}
													</span>
												</Link>
											) : (
												<div className="rounded-lg border border-gray-200 dark:border-gray-700">
													<button
														type="button"
														onClick={() => toggleSection(group.label)}
														className="w-full flex items-center justify-between px-3 py-3 text-left font-medium text-gray-800 dark:text-gray-200"
													>
														<span>{group.label}</span>

														{openSections[group.label] ? (
															<ChevronDown size={18} />
														) : (
															<ChevronRight size={18} />
														)}
													</button>

													<motion.div
														initial={false}
														animate={{
															height: openSections[group.label] ? "auto" : 0,
															opacity: openSections[group.label] ? 1 : 0,
														}}
														transition={{ duration: 0.2 }}
														className="overflow-hidden"
													>
														<div className="pb-2">
															{group.items?.map((item) => (
																<Link
																	key={item.path}
																	to={item.path}
																	onClick={closeMenu}
																	className={`block mx-2 px-3 py-2 rounded-md text-sm ${
																		isActive(item.path)
																			? "bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300"
																			: "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
																	}`}
																>
																	<span className="inline-flex items-center gap-2">
																		{item.label}
																		{isUnvisited(item.path) && <NewBadge />}
																	</span>
																</Link>
															))}
														</div>
													</motion.div>
												</div>
											)}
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
													className="w-full py-2 px-2 rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-gray-800 dark:text-slate-100"
													aria-label="Select theme mode"
												>
													{modes.map((m) => (
														<option key={m} value={m}>
															{m[0].toUpperCase() + m.slice(1)}
														</option>
													))}
												</select>
												<p className="mt-1 text-xs text-gray-900 dark:text-gray-400">
													System follows your OS/browser preference automatically.
												</p>
											</div>

											<Button
												variant="outline"
												fullWidth
												onClick={toggleTheme}
												className={`w-full flex items-center justify-center gap-2 text-xs ${mode === 'dark' ? 'text-white' : mode === 'light' ? 'text-gray-800' : 'text-yellow-300'}`}
												leftIcon={
													mode === 'system' ? (
														<SunMoon size={20} color='yellow' />
													) : (
														<>
															{isDarkMode ? <Sun size={20} color='black' /> : <Moon size={20} color='white' />}
														</>
													)
												}
											>

												Switch to {mode === 'system' ? 'System' : isDarkMode ? 'Light' : 'Dark'} Mode
											</Button>
											
										</div>

										{user ? (
											<>
												<div className="w-full space-y-2">
													<div
														className="
															w-full
															rounded-2xl
															p-4

															bg-gradient-to-br
															from-green-100
															to-green-50

															dark:from-green-900/20
															dark:to-green-900/10

															border
															border-green-200
															dark:border-green-700/30
														"
													>
														<div className="flex items-center justify-between">
															<div>
																<p className="text-xs uppercase tracking-wide text-green-700 dark:text-green-300 font-medium">
																	Token Balance
																</p>

																<h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
																	{Intl.NumberFormat().format(displayedTokenBalance)}
																</h3>
															</div>

															<div
																className="
																	h-12
																	w-12
																	rounded-2xl
																	bg-green-400

																	flex
																	items-center
																	justify-center

																	text-xl
																	font-bold
																	text-green-900

																	shadow-md
																"
															>
																◎
															</div>
														</div>

														<Button
															variant="outline"
															size="sm"
															fullWidth
															className="mt-4"
															onClick={() => {
																navigate('/pricing#token-packs');
																closeMenu();
															}}
														>
															Recharge Tokens
														</Button>
													</div>
												</div>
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
													onClick={() => {
														closeMenu?.();
														open('login');
													}}
													className="block px-3 py-2 text-center rounded-md text-base font-medium w-full"
												>
													Login
												</Button>
												<Button
													replace
													onClick={() => {
														closeMenu?.();
														open('signup');
													}}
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

								<div className="mt-auto px-4 py-4 border-t border-gray-200 dark:border-gray-700">
									<p className="text-xs text-gray-600 dark:text-gray-400">
										{Setting?.branding?.copyright || '© 2025 OpenBeam. All rights reserved.'}
									</p>
									<div className="mt-2 flex gap-3 text-xs">
										<a 
											href="/terms-of-service" 
											target="_blank"
											title="Terms of Service"
											aria-label='Terms of Service'  
											onClick={closeMenu} className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white">
											Terms
										</a>
										<a href="/privacy" target="_blank" title="Privacy Policy" aria-label="Privacy Policy" onClick={closeMenu} className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white">
											Privacy
										</a>
										<a href="/contact" target="_blank" title="Contact Us" aria-label="Contact Us" onClick={closeMenu} className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white">
											Contact
										</a>
									</div>
								</div>
							</div>
						</div>
					</>
				)}
			</AnimatePresence>
			<QRCodeScannerModal
				open={qrOpen}
				onClose={() => toggleQrScanner(false)}
				onScan={data => {
					logger.info("Scanned QR code:", data);
					if (data) {
						if(isBrowser){
							window.open(data, '_blank');
						}
					} else {
						logger.error("Invalid QR code scanned:", data);
						toast({
							title: 'Invalid QR Code',
							description: 'Please scan a valid OpenBeam live share QR code.',
							variant: 'warning',
						});
					}
				}}
			/>
			{showLogoutConfirm && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
					<div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 w-full max-w-xs">
						<h2 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">Confirm Logout</h2>
						<p className="mb-4 text-gray-600 dark:text-gray-300">Are you sure you want to log out?</p>
						<div className="flex justify-end gap-2">
							<button
								className="px-4 py-2 rounded bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600"
								onClick={() => setShowLogoutConfirm(false)}
							>
								Cancel
							</button>
							<button
								className="px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700"
								onClick={() => {
									logout();
									setShowLogoutConfirm(false);
									setProfileMenuOpen(false);
								}}
							>
								Logout
							</button>
						</div>
					</div>
				</div>
			)}
		</header>
	);
};
export default Header;