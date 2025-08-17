import { Link } from 'react-router-dom';
import { FileUp } from 'lucide-react';
import { useSettings } from '../../contexts/SettingContext';

export const Footer = () => {
	const { Setting } = useSettings();
	return (
		<footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
			<div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:py-16 lg:px-8">
				<div className="xl:grid xl:grid-cols-3 xl:gap-8">
					<div className="space-y-8 xl:col-span-1">
						<div className="flex items-center">
							<FileUp className="h-8 w-8 text-primary-600 dark:text-primary-400" />
							<span className="ml-2 text-xl font-bold text-gray-900 dark:text-white">{Setting?.seo?.siteTitle}</span>
						</div>
						<p className="text-gray-600 dark:text-gray-300 text-base">
							{Setting?.seo?.siteDescription || 'Your go-to solution for secure and temporary file sharing.'}
						</p>
						<div className="flex space-x-6">
							{
								Setting?.seo?.linkedin && (
									<a href={Setting.seo.linkedin} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
										<span className="sr-only">LinkedIn</span>
										<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-linkedin-icon lucide-linkedin"><path d="M16 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0z"/><path d="M2 12h4v10H2z"/><path d="M22 12h-4v10h4z"/></svg>
									</a>
								)
							}
							{
								Setting?.seo?.github && (
									<a href={Setting.seo.github} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
										<span className="sr-only">GitHub</span>
										<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-github-icon lucide-github"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>
									</a>
								)
							}
							{
								Setting?.seo?.twitter && (
									<a href={Setting.seo.twitter} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
										<span className="sr-only">Twitter</span>
										<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-twitter-icon lucide-twitter"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"/></svg>
									</a>
								)
							}
							{
								Setting?.seo?.instagram && (
									<a href={Setting.seo.instagram} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
										<span className="sr-only">Instagram</span>
										<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-instagram-icon lucide-instagram"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
									</a>
								)
							}
						</div>
					</div>
					<div className="mt-12 grid grid-cols-2 gap-8 xl:mt-0 xl:col-span-2">
						<div className="md:grid md:grid-cols-2 md:gap-8">
							<div>
								<h3 className="text-sm font-semibold text-gray-500 dark:text-gray-300 tracking-wider uppercase">Product</h3>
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
									{/* <li>
										<Link to="/features" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											Features
										</Link>
									</li> */}
									{/* <li>
										<Link to="/pricing" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											Pricing
										</Link>
									</li> */}
									<li>
										<Link to="/blog" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											Blog
										</Link>
									</li>
								</ul>
							</div>
							<div className="mt-12 md:mt-0">
								<h3 className="text-sm font-semibold text-gray-500 dark:text-gray-300 tracking-wider uppercase">Support</h3>
								<ul role="list" className="mt-4 space-y-4">
									<li>
										<Link to="/faq" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											FAQ
										</Link>
									</li>
									<li>
										<Link to="/help" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											Help Center
										</Link>
									</li>
									<li>
										<Link to="/contact" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											Contact Us
										</Link>
									</li>
									<li>
										<Link to="/about" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											About
										</Link>
									</li>
								</ul>
							</div>
						</div>
						<div className="md:grid md:grid-cols-2 md:gap-8">
							<div>
								<h3 className="text-sm font-semibold text-gray-500 dark:text-gray-300 tracking-wider uppercase">Legal</h3>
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
								<h3 className="text-sm font-semibold text-gray-500 dark:text-gray-300 tracking-wider uppercase">Company</h3>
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
									{/* <li>
										<Link to="/careers" className="text-base text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
											Careers
										</Link>
									</li> */}
								</ul>
							</div>
						</div>
					</div>
				</div>
				<div className="mt-12 border-t border-gray-200 dark:border-gray-700 pt-8">
					<p className="text-base text-gray-500 dark:text-gray-400 text-center">
						{Setting?.branding?.copyright}
					</p>
				</div>
			</div>
		</footer>
	);
};