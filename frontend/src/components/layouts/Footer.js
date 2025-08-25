import { Link } from 'react-router-dom';
import { FileUp,Newspaper } from 'lucide-react';
import { useSettings } from '../../contexts/SettingContext';
import { openSocial } from '../../config';
import { useToast } from '../../contexts/ToastingContext';
import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import {motion} from 'framer-motion';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
export const Footer = () => {
	const {user} = useAuth();
	const { Setting, subscribeToNewsletter } = useSettings();
	const [email, setEmail] = useState('');
	const handleSubmit = (e) => {
		e.preventDefault();
		subscribeToNewsletter(email);
		setEmail('');
	}
	return (
		<footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 min-h-[400px]">
			<div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:py-16 lg:px-8">
				<div className="xl:grid xl:grid-cols-3 xl:gap-8">
					<div className="space-y-8 xl:col-span-1">
						<h1 className="flex items-center">
							{
								Setting?.branding?.logo ? <LazyLoadImage
									src={Setting?.branding?.logo || "/logo2.png"}
									alt="OpenBeam Logo"
									className="xl:h-12 xl:w-12 sm:h-6 sm:w-6 w-10 h-10 object-cover"
								/> : (
									<FileUp className="xl:h-8 xl:w-8 sm:h-6 sm:w-6 w-10 h-10 text-primary-600 dark:text-primary-400" />
								)
							}
							<span className="ml-2 text-xl font-bold text-gray-900 dark:text-white">{Setting?.seo?.siteTitle}</span>
						</h1>
						<p className="text-gray-600 dark:text-gray-300 text-base">
							{Setting?.seo?.siteDescription || 'Your go-to solution for secure and temporary file sharing.'}
						</p>
						<div className="flex space-x-6">
							{
								Setting?.seo?.linkedin && (
									<button onClick={()=> openSocial("linkedin", Setting.seo.linkedin)} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
										<span className="sr-only">LinkedIn</span>
										<svg
											xmlns="http://www.w3.org/2000/svg"
											width="24"
											height="24"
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
										<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-github-icon lucide-github"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>
									</button>
								)
							}
							{
								Setting?.seo?.twitter && (
									<button onClick={()=> openSocial("twitter", Setting.seo.twitter)} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
										<span className="sr-only">Twitter</span>
										<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-twitter-icon lucide-twitter"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"/></svg>
									</button>
								)
							}
							{
								Setting?.seo?.instagram && (
									<button onClick={()=> openSocial("instagram", Setting.seo.instagram)} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
										<span className="sr-only">Instagram</span>
										<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-instagram-icon lucide-instagram"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
									</button>
								)
							}
							{
								Setting?.seo?.facebook && (
									<button onClick={()=> openSocial("facebook", Setting.seo.facebook)} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
										<span className="sr-only">Facebook</span>
										<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-facebook-icon lucide-facebook"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v10h4V14h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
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
											width="24"
											height="24"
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
						<div className="mt-6">
							<motion.a
								href="https://www.producthunt.com/products/open-beam-files-sharing-upto-50gb?embed=true&utm_source=badge-featured&utm_medium=badge&utm_source=badge-openbeam"
								target="_blank"
								rel="noopener noreferrer"
								initial={{ opacity: 0, y: 10 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.6, delay: 0.3 }}
								className="inline-flex items-center justify-center"
								whileHover={{
								scale: 1.05,
								boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
								}}
							>
								<div className="rounded-xl bg-white dark:bg-gray-800 p-2 shadow-md border border-gray-200 dark:border-gray-700">
									<LazyLoadImage
										effect="blur"
										src={
										document.documentElement.classList.contains("dark")
											? "https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1008169&theme=dark"
											: "https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1008169&theme=light"
										}
										alt="OpenBeam – Free File Sharing up to 50GB | Product Hunt"
										className="h-12 w-auto"
									/>
								</div>
							</motion.a>
						</div>
					</div>
					<div className="mt-12 grid grid-cols-2 gap-8 xl:mt-0 xl:col-span-2">
						<div className="md:grid md:grid-cols-2 md:gap-8">
							<div>
								<h3 className="text-lg font-semibold text-gray-500 dark:text-gray-300 tracking-wider">FEATURES</h3>
								<ul role="list" className="mt-4 space-y-4">
									<li>
										<Link to="/" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											Home
										</Link>
									</li>
									<li>
										<Link to="/upload" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											Upload
										</Link>
									</li>
									{
										user && (
											<>
												<li>
													<Link to="/folder-upload" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
														Upload Folders
													</Link>
												</li>
												<li>
													<Link to="/live-share" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
														Real-Time Share
													</Link>
												</li>
											</>
										)
									}
								</ul>
							</div>
							<div className="mt-12 md:mt-0">
								<h3 className="text-lg font-semibold text-gray-500 dark:text-gray-300 tracking-wider">SUPPORT</h3>
								<ul role="list" className="mt-4 space-y-4">
									<li>
										<Link to="/faq" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											FAQ
										</Link>
									</li>
									<li>
										<Link to="/contact" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											Help Center
										</Link>
									</li>
								</ul>
							</div>
						</div>
						<div className="md:grid md:grid-cols-2 md:gap-8">
							<div>
								<h3 className="text-lg font-semibold text-gray-500 dark:text-gray-300 tracking-wider">LEGAL</h3>
								<ul role="list" className="mt-4 space-y-4">
									<li>
										<Link to="/privacy" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											Privacy Policy
										</Link>
									</li>
									<li>
										<Link to="/terms" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											Terms of Service
										</Link>
									</li>
									<li>
										<Link to="/cookies" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											Cookie Policy
										</Link>
									</li>
								</ul>
							</div>
							<div className="mt-12 md:mt-0">
								<h3 className="text-lg font-semibold text-gray-500 dark:text-gray-300 tracking-wider">COMPANY</h3>
								<ul role="list" className="mt-4 space-y-4">
									<li>
										<Link to="/about" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											About Us
										</Link>
									</li>
									<li>
										<Link to="/blog" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											Blog
										</Link>
									</li>
								</ul>
							</div>
						</div>
					</div>
					
				</div>

				{/* Add your custom section here */}
				<div className="mt-12 text-center min-h-[120px]">
					 <h3 className="text-lg font-semibold flex items-center justify-center space-x-2 text-gray-900 dark:text-white mb-4">
						<Newspaper className="h-8 w-8 text-primary-600 dark:text-primary-400" />
						<span className='ml-2 text-xl font-bold'>Newsletter</span>
					</h3>
					<form
						onSubmit={handleSubmit}
						className="flex flex-col sm:flex-row items-center justify-center gap-2 max-w-lg mx-auto"
					>
						<input
							type="email"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							placeholder="Your email address"
							className="flex-1 w-full px-4 py-2 rounded-md border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
						/>
						<button
							type="submit"
							className="px-6 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
						>
							Subscribe
						</button>
					</form>
				</div>

				{/* End custom section */}

				<div className="mt-12 border-t border-gray-200 dark:border-gray-700 pt-8">
					<p className="text-base text-gray-500 dark:text-gray-400 text-center">
						{Setting?.branding?.copyright || "© 2025 OpenBeam. All rights reserved."}
					</p>

				</div>
			</div>
		</footer>
	);
};