import { Link } from "react-router-dom";
import { FileUp } from "lucide-react";
import { useSettings } from "../../contexts/SettingContext";
import { openSocial } from "../../config";

export const Footer = () => {
	const { Setting } = useSettings();
	return (
		<footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
			<div className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:py-16 lg:px-8">
				
				{/* Top Section */}
				<div className="xl:grid xl:grid-cols-3 xl:gap-8">
				
				{/* Branding */}
				<div className="space-y-6 xl:col-span-1 text-center sm:text-left">
					<div className="flex justify-center sm:justify-start items-center">
						<FileUp className="h-8 w-8 text-primary-600 dark:text-primary-400" />
						<span className="ml-2 text-xl font-bold text-gray-900 dark:text-white">
							{Setting?.seo?.siteTitle}
						</span>
					</div>
					<p className="text-gray-600 dark:text-gray-300 text-base max-w-md mx-auto sm:mx-0">
					{Setting?.seo?.siteDescription ||
						"OpenBeam lets you share files up to 50GB seamlessly, securely, and without registration. Fast, private, and encrypted file transfers for everyone."}
					</p>
					
					{/* Social Links */}
					<div className="flex justify-center sm:justify-start space-x-6">
						{Setting?.seo?.linkedin && (
							<button
								onClick={()=> openSocial('linkedin',Setting?.seo?.linkedin)}
								className="text-gray-500 hover:text-gray-900 dark:hover:text-white"
							>
							<span className="sr-only">LinkedIn</span>
								{/* LinkedIn Icon */}
								<svg
									xmlns="http://www.w3.org/2000/svg"
									width="24" height="24"
									fill="none"
									stroke="currentColor"
									strokeWidth="2"
									strokeLinecap="round"
									strokeLinejoin="round"
									className="lucide lucide-linkedin"
								>
									<path d="M16 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0z"/>
									<path d="M2 12h4v10H2z"/>
									<path d="M22 12h-4v10h4z"/>
								</svg>
							</button>
						)}
						{Setting?.seo?.github && (
							<button
								onClick={()=> openSocial('github',Setting?.seo?.github)}
								className="text-gray-500 hover:text-gray-900 dark:hover:text-white"
							>
							<span className="sr-only">GitHub</span>
								{/* GitHub Icon */}
								<svg
									xmlns="http://www.w3.org/2000/svg"
									width="24" height="24"
									fill="none"
									stroke="currentColor"
									strokeWidth="2"
									strokeLinecap="round"
									strokeLinejoin="round"
									className="lucide lucide-github"
								>
									<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5..."/>
								</svg>
							</button>
						)}
						{Setting?.seo?.twitter && (
							<button
								onClick={()=> openSocial('twitter',Setting?.seo?.twitter)}
								className="text-gray-500 hover:text-gray-900 dark:hover:text-white"
							>
							<span className="sr-only">Twitter</span>
							{/* Twitter Icon */}
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="24" height="24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
								className="lucide lucide-twitter"
							>
								<path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4..."/>
							</svg>
							</button>
						)}
						{Setting?.seo?.instagram && (
							<button
								onClick={()=> openSocial('instagram',Setting?.seo?.instagram)}
								className="text-gray-500 hover:text-gray-900 dark:hover:text-white"
							>
								<span className="sr-only">Instagram</span>
								{/* Instagram Icon */}
								<svg
									xmlns="http://www.w3.org/2000/svg"
									width="24" height="24"
									fill="none"
									stroke="currentColor"
									strokeWidth="2"
									strokeLinecap="round"
									strokeLinejoin="round"
									className="lucide lucide-instagram"
								>
									<rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
									<path d="M16 11.37A4 4 0 1 1 12.63 8..."/>
								</svg>
							</button>
						)}
						</div>
					</div>

					{/* Links Section */}
					<div className="mt-12 grid grid-cols-2 gap-8 sm:grid-cols-4 xl:mt-0 xl:col-span-2 text-center sm:text-left">
						
						{/* Product */}
						<div>
							<h3 className="text-sm font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider">
								Product
							</h3>
							<ul className="mt-4 space-y-2">
								<li><Link to="/" className="hover:text-primary-600">Home</Link></li>
								<li><Link to="/upload" className="hover:text-primary-600">Upload</Link></li>
								<li><Link to="/blog" className="hover:text-primary-600">Blog</Link></li>
							</ul>
						</div>

						{/* Support */}
						<div>
							<h3 className="text-sm font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider">
								Support
							</h3>
							<ul className="mt-4 space-y-2">
								<li><Link to="/faq" className="hover:text-primary-600">FAQ</Link></li>
								<li><Link to="/contact" className="hover:text-primary-600">Help Center</Link></li>
								<li><Link to="/about" className="hover:text-primary-600">About</Link></li>
							</ul>
						</div>

						{/* Legal */}
						<div>
							<h3 className="text-sm font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider">
								Legal
							</h3>
							<ul className="mt-4 space-y-2">
								<li><Link to="/privacy" className="hover:text-primary-600">Privacy Policy</Link></li>
								<li><Link to="/terms" className="hover:text-primary-600">Terms of Service</Link></li>
								<li><Link to="/cookies" className="hover:text-primary-600">Cookie Policy</Link></li>
							</ul>
						</div>

						{/* Company */}
						<div>
							<h3 className="text-sm font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider">
								Company
							</h3>
							<ul className="mt-4 space-y-2">
								<li><Link to="/about" className="hover:text-primary-600">About Us</Link></li>
								<li><Link to="/blog" className="hover:text-primary-600">Blog</Link></li>
							</ul>
						</div>
					</div>
				</div>

				{/* Bottom */}
				<div className="mt-10 border-t border-gray-200 dark:border-gray-700 pt-6">
					<p className="text-sm text-gray-500 dark:text-gray-400 text-center">
						{Setting?.branding?.copyright}
					</p>
				</div>
			</div>
		</footer>
	);
};
