import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useEffect, useState, Suspense, lazy, useCallback, useMemo, useRef } from 'react';
import { Upload, ArrowRight, Bookmark, File, Cloud, CloudUploadIcon } from 'lucide-react';

import { Button } from '../components/ui/Button';
import { useData } from '../contexts/DataContext';
import { useSettings } from '../contexts/SettingContext';
import { useDispatch } from 'react-redux';
import { updateBookMark } from '../store-slice/blog-slice';
import SEOManager from '../hooks/SEOManager';

import { CLIENT_URL, FEATURE_TRAIN_ITEMS } from '../config';

import useDragScroll from '../hooks/useDragScroll';


const LoadingSpinner = lazy(() => import('../components/overlays/LoadingSpinner'));
const AutoScrollContainer = lazy(() => import('../components/ui/AutoScrollContainer'));
const NewsletterSignup = lazy(() => import('../components/common/NewsletterSignup'));
const DemoVideoSection = lazy(() => import('../components/home/DemoVideoSection'));
const FeatureCard = lazy(() => import("../components/home/FeatureCard"));
const StatisticCard = lazy(() => import("../components/home/StatisticCard"));
const TestimonialCard = lazy(() => import("../components/home/TestimonialCard"));
const SimpleFileUploader = lazy(() => import("../components/layouts/SimpleFileUploader"));
const SimpleFolderUploader = lazy(() => import("../components/layouts/SimpleFolderUploader"));

const containerVariants = {
	hidden: { opacity: 0 },
	show: { opacity: 1, transition: { staggerChildren: 0.2 } },
};

export const HomePage = () => {
	const dispatch = useDispatch();
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const { isLoading, HomePageContent, featuredBlogs } = useData();
	const { subscribeToNewsletter } = useSettings();

	const [HeroContent, setHeroContent] = useState({});
	const [mounted, setMounted] = useState(false);
	const [showSideBanner, setShowSideBanner] = useState(false);

	const toggleBookmark = id => dispatch(updateBookMark(id));



	const { scrollY } = useScroll();
	const scrollRef = useRef(null);
	useDragScroll(scrollRef);

	const blob1Y = useTransform(scrollY, [0, 600], [0, 120]);
	const blob2Y = useTransform(scrollY, [0, 600], [0, 180]);
	const blob3Y = useTransform(scrollY, [0, 600], [0, 240]);
	const icon1Y = useTransform(scrollY, [0, 600], [0, 80]);
	const icon2Y = useTransform(scrollY, [0, 600], [0, 100]);
	const icon3Y = useTransform(scrollY, [0, 600], [0, 120]);


	const updateActiveTabs = useCallback((type) => {
		const params = new URLSearchParams(searchParams);
		params.set('tab', type);
		navigate(`?${params.toString()}`, { replace: true });
	},[]);
	const activeTabs = useMemo(()=>{
		return searchParams.get('tab') || 'file';
	},[searchParams])
	useEffect(() => {
	}, []);
	useEffect(() => {
		setMounted(true);
		if (HomePageContent) {
			setHeroContent(HomePageContent?.HeroContent);
		}
	}, [HomePageContent]);
	const testimonials = useMemo(()=>{
		return HomePageContent?.Testimonials.filter(t => t.enable) || [];
	},[HomePageContent]);

	const statistics = useMemo(()=>{
		return HomePageContent?.statistics.filter(s => s.enable) || [];
	},[HomePageContent])
	const howItWorks = useMemo(()=>{
		return HomePageContent?.howItWorks.filter(h => h.enable) || [];
	},[HomePageContent]);
	const whyChooseUs = useMemo(()=>{
		return HomePageContent?.whyChooseUs.filter(f => f.enable) || [];
	},[HomePageContent]);
	const howDemoVideos = useMemo(()=>{
		return HomePageContent?.DemoVideos?.enable ? HomePageContent?.DemoVideos : null;
	},[HomePageContent]);

	const onTabKeyDown = useCallback((e) => {
		const order = ['file','folder'];
		const idx = order.indexOf(searchParams.get('tab') || 'file');
		if (e.key === 'ArrowRight') {
			e.preventDefault();
			updateActiveTabs(order[(idx + 1) % order.length]);
		} else if (e.key === 'ArrowLeft') {
			e.preventDefault();
			updateActiveTabs(order[(idx - 1 + order.length) % order.length]);
		}
	}, [activeTabs, searchParams, updateActiveTabs]);

	// Delayed, optional side banner for smart link
	// Shows once per page load after a short delay
	useEffect(() => {
		const timer = setTimeout(() => {
			setShowSideBanner(true);
		}, 3000);
		return () => clearTimeout(timer);
	}, []);

	const handleDismissBanner = () => {
		setShowSideBanner(false);
	};

	if (isLoading || !HomePageContent) {
		return <LoadingSpinner />;
	}
    return (
      <main className="relative isolate bg-gray-50 dark:bg-gray-900 w-full min-h-screen">
        <SEOManager canonical={`${CLIENT_URL}/`} />
        <section
          	className="fixed inset-0 z-0 overflow-hidden flex flex-col justify-center items-center"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-green-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/60 via-white/50 to-gray-100/40 dark:from-gray-900/85 dark:via-gray-800/70 dark:to-gray-900/75" />

				{mounted && (
					<>
						<motion.div style={{ y: blob1Y }} className="absolute -top-40 -left-40 w-96 h-96 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-full blur-3xl opacity-30 animate-pulse" />
						<motion.div style={{ y: blob2Y }} className="absolute top-16 -right-24 w-80 h-80 bg-gradient-to-r from-teal-400 to-green-500 rounded-full blur-3xl opacity-25 animate-pulse delay-700" />
						<motion.div style={{ y: blob3Y }} className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[480px] h-[480px] bg-gradient-to-r from-blue-300 to-green-300 rounded-full blur-3xl opacity-20 animate-pulse delay-1500" />
						<motion.div style={{ y: icon2Y }} className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-gradient-to-r from-gray-200 to-gray-100 rounded-full blur-2xl opacity-30" />

						<motion.span style={{ y: icon1Y }} className="absolute">
							<CloudUploadIcon className="floating-icon left-[10%] top-[22%] text-blue-500 opacity-40 drop-shadow-sm" size={52} />
						</motion.span>
						<motion.span style={{ y: icon2Y }} className="absolute">
							<File className="floating-icon right-[15%] top-[30%] text-teal-500 opacity-40 drop-shadow-sm" size={48} />
						</motion.span>
						<motion.span style={{ y: icon3Y }} className="absolute">
							<Cloud className="floating-icon left-[22%] bottom-[26%] text-green-500 opacity-40 drop-shadow-sm" size={56} />
						</motion.span>
					</>
				)}

				<div className="relative z-10 w-full h-max max-w-7xl mx-auto px-6 flex justify-center">
					<motion.div
						initial={{ opacity: 0, x: 30 }}
						animate={{ opacity: 1, x: 0 }}
						transition={{ duration: 1 }}
						className="w-full max-w-[30rem] sm:max-w-md mt-20 md:max-w-2xl backdrop-blur-sm bg-white/70 dark:bg-gray-800/60 rounded-xl shadow-lg border border-blue-100 dark:border-gray-700"
					>
						<div
							role="tablist"
							aria-label="Upload type"
							onKeyDown={onTabKeyDown}
							className="flex items-center justify-center gap-2 sm:gap-4 px-4 pt-4"
						>
								<button
									role="tab"
									aria-selected={activeTabs === 'file'}
									tabIndex={activeTabs === 'file' ? 0 : -1}
									onClick={() => updateActiveTabs('file')}
									className={`text-xs sm:text-sm font-medium px-3 sm:px-4 py-2 rounded-full transition
										${activeTabs === 'file'
										? 'bg-blue-600 text-white shadow'
										: 'bg-white/60 dark:bg-gray-700/50 text-gray-700 dark:text-gray-200 hover:bg-blue-100 dark:hover:bg-gray-600'}`}
								>
									Files
								</button>
								<button
									role="tab"
									aria-selected={activeTabs === 'folder'}
									tabIndex={activeTabs === 'folder' ? 0 : -1}
									onClick={() => updateActiveTabs('folder')}
									className={`text-xs sm:text-sm font-medium px-3 sm:px-4 py-2 rounded-full transition
										${activeTabs === 'folder'
										? 'bg-green-600 text-white shadow'
										: 'bg-white/60 dark:bg-gray-700/50 text-gray-700 dark:text-gray-200 hover:bg-green-100 dark:hover:bg-gray-600'}`}
								>
									Folders
								</button>
						</div>
						<Suspense
							fallback={
								<div className="min-h-[300px] sm:min-h-[420px] flex flex-col items-center justify-center w-full">
								<div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
									<p className="mt-4 text-gray-600 dark:text-gray-300 text-sm font-medium">
										Loading Uploaders...
									</p>
								</div>
							}
						>
							{activeTabs === 'file' && (
								<div
									role="tabpanel"
									aria-labelledby="file-tab"
									className="px-2 pb-6 pt-2"
								>
									<SimpleFileUploader />
								</div>
							)}
							{activeTabs === 'folder' && (
								<div
									role="tabpanel"
									aria-labelledby="folder-tab"
									className="px-2 pb-6 pt-2"
								>
									<SimpleFolderUploader />
								</div>
							)}
						</Suspense>

						<div className="relative mt-2 mb-4">
							<div className="overflow-hidden rounded-full border border-gray-200 dark:border-gray-700 bg-white/60 dark:bg-gray-800/50 backdrop-blur-sm">
								<div
									aria-label="Available advanced features"
									role="list"
									className="flex whitespace-nowrap animate-feature-train will-change-transform"
								>
									{FEATURE_TRAIN_ITEMS.concat(FEATURE_TRAIN_ITEMS).map((item, i) => (
										<span
											role="listitem"
											key={i}
											className="px-4 py-2 text-[11px] sm:text-xs md:text-sm font-medium text-gray-700 dark:text-gray-200 flex items-center gap-1"
										>
										<span className="inline-block h-2 w-2 rounded-full bg-gradient-to-br from-blue-500 to-green-500" />
											{item}
										</span>
									))}
								</div>
							</div>
							<div className="absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-white dark:from-gray-800 to-transparent pointer-events-none" />
							<div className="absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-white dark:from-gray-800 to-transparent pointer-events-none" />
						</div>
						<style>
							{`
								@keyframes feature-train {
								0% { transform: translateX(0); }
								100% { transform: translateX(-50%); }
								}
								.animate-feature-train {
								animation: feature-train 30s linear infinite;
								}
								@media (prefers-reduced-motion: reduce) {
								.animate-feature-train { animation: none; }
								}
							`}
						</style>
						</motion.div>
					</div>
				<div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-b from-transparent via-white/40 to-white dark:via-gray-800/30 dark:to-gray-900 pointer-events-none" />
			</section>

			<div className="h-screen w-full" aria-hidden="true" />

			<div className="relative z-10">
				{whyChooseUs.length > 0 && (
					<section className="relative z-10 py-12 sm:py-16 bg-white dark:bg-gray-800">
						<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
							<div className="text-center">
								<h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
									Why choose OpenBeam?
								</h3>
								<p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
									Simple, secure, and lightning-fast file sharing without compromises.
								</p>
							</div>
							<div className="flex pt-4 flex-wrap items-center justify-center gap-6">
								<Suspense fallback={
									<div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-8">
										{[...Array(4)].map((_, i) => (
											<div
												key={i}
												className="p-6 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-900 animate-pulse"
											>
												<div className="h-5 w-32 bg-gray-300 dark:bg-gray-700 rounded mb-4"></div>
												<div className="h-4 w-48 bg-gray-200 dark:bg-gray-800 rounded mb-3"></div>
												<div className="h-4 w-40 bg-gray-200 dark:bg-gray-800 rounded mb-3"></div>
												<div className="h-4 w-28 bg-gray-200 dark:bg-gray-800 rounded"></div>
											</div>
										))}
										</div>
									}
								>
									{whyChooseUs.map((feature, index) => <FeatureCard key={index} feature={feature} index={index} />)}
								</Suspense>
							</div>
						</div>
					</section>
				)}

				{/* How It Works Section */}
				{howItWorks.length > 0 && (
					<section className="relative z-10 py-12 sm:py-16 bg-gray-50 dark:bg-gray-900">
						<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
							<div className="text-center">
								<h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
									How It Works
								</h2>
								<p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
									Sharing files has never been easier. Just four simple steps.
								</p>
							</div>
							<div className="flex pt-4 flex-wrap items-center justify-center gap-6">
								{howItWorks.map((step, index) => (
									<motion.div
										key={index}
										initial={{ opacity: 0, y: 20 }}
										whileInView={{ opacity: 1, y: 0 }}
										whileHover={{ scale: 1.04, boxShadow: '0 8px 32px rgba(99,102,241,0.12)' }}
										transition={{ duration: 0.5, delay: index * 0.1 }}
										viewport={{ once: true }}
										className="flex w-max flex-col rounded-lg shadow-lg overflow-hidden bg-white dark:bg-gray-800 cursor-pointer"
									>
										<div className="flex-1 p-6 flex flex-col justify-between">
											<div className="flex-1">
												<div className="flex items-center">
													<span className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-primary-500 flex items-center justify-center text-white text-base sm:text-lg font-bold">
														{index + 1}
													</span>
													<p className="ml-3 text-base sm:text-xl font-semibold text-gray-900 dark:text-white">{step.title}</p>
												</div>
												<p className="mt-4 text-sm sm:text-base text-gray-600 dark:text-gray-300">{step.description}</p>
											</div>
										</div>
									</motion.div>
								))}
							</div>
						</div>
					</section>
				)}
				{/* Blog Section */}
				<section className={`py-12 sm:py-16 bg-gray-50 dark:bg-gray-900 ${featuredBlogs?.length === 0 ? 'hidden' : ''}`}>
					<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
						<div className="text-center mb-8">
							<h2 className="text-2xl sm:3xl font-extrabold text-gray-900 dark:text-white">
								Latest Blog Posts
							</h2>
							<p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
								Tips, updates, and stories from the OpenBeam team.
							</p>
						</div>
						{featuredBlogs.length > 0 ? (
							<AutoScrollContainer>

								{featuredBlogs.map((blog, idx) => (
									<motion.div
										key={idx}
										className="min-w-[320px] ml-2 max-w-xs flex-shrink-0"
										variants={{
											hidden: { opacity: 0, y: 40, scale: 0.95 },
											show: { opacity: 1, y: 0, scale: 1 }
										}}
										transition={{ duration: 0.5 }}
									>
									<div className="p-6 flex-1 flex flex-col">
										<div className="relative aspect-video">
											<Link 
												to={`/blog/${blog.slug}`}
												aria-label={`Read blog: ${blog.title}`}
											>
												<img 
													src={blog.coverImage} 
													alt={blog.title || "Blog Cover Image"}
													className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
												/>
											</Link>
											<div className="absolute top-3 left-3">
												<span className="bg-primary-600 text-white px-2 py-1 rounded-full text-xs font-medium">
													Featured
												</span>
											</div>
											<div className="absolute top-3 right-3">
												<button
													onClick={e => { e.stopPropagation(); toggleBookmark(blog._id); }}
													className="p-2 bg-white/80 backdrop-blur rounded-full hover:bg-white transition"
												>
													<Bookmark className={`h-4 w-4 ${blog.bookmarked ? 'fill-current text-primary-600' : 'text-gray-600'}`} />
												</button>
											</div>
										</div>
										<button onClick={() => navigate(`/blog/${blog.slug}`)}>
											<h2 className="text-sm sm:text-base md:text-lg font-bold text-gray-900 dark:text-white mb-2 line-clamp-2 hover:text-primary-600 transition-colors">
												{blog.title}
											</h2>
										</button>
										<p className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm md:text-base mb-4 line-clamp-3">
											{blog.excerpt}
										</p>
										<div className="flex items-center justify-between mt-auto">
											<div className="flex items-center gap-2">
												<img
													src={blog.author.avatar}
													alt={blog.author.name || "Author-Avatar"}
													className="h-6 w-6 sm:h-7 sm:w-7 rounded-full"
												/>
												<span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">{blog.author.name}</span>
											</div>
											<span className="text-xs sm:text-sm text-gray-400 dark:text-gray-500">
												{new Date(blog.createdAt).toLocaleDateString()}
											</span>
										</div>
									</div>
								</motion.div>	
							))}
							</AutoScrollContainer>
						) : (
							<div className="col-span-full text-center text-gray-500 dark:text-gray-400 py-12">
								No blog posts available yet.
							</div>
						)}
						<div className="mt-8 flex justify-center">
							<Link to="/blog">
								<Button variant="primary" size="lg" className="text-base sm:text-lg md:text-xl" leftIcon={<ArrowRight className="h-5 w-5" />}>
									View All Blogs
								</Button>
							</Link>
						</div>
					</div>
				</section>
				{/* Demo Videos Section */}
				{howDemoVideos?.enable && (
					<section className="py-12 sm:py-16 bg-white dark:bg-gray-800">
						<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
							<motion.div className="text-center mb-8" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} viewport={{ once: true }}>
								<h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
									{howDemoVideos.title}
								</h2>
								<p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
									{howDemoVideos.description}
								</p>
							</motion.div>
							<AutoScrollContainer>
								<div
									ref={scrollRef}
									className="flex flex-nowrap gap-6 py-2 cursor-grab scrollbar-thin scrollbar-thumb-gray-400/80 scrollbar-track-gray-200/80"
									style={{ WebkitOverflowScrolling: 'touch' }}
								>
									{howDemoVideos.demoVideos.map((video, index) => (
										<motion.div
											key={index}
											className="min-w-[320px] ml-2 max-w-xs flex-shrink-0"
											variants={{
												hidden: { opacity: 0, y: 40, scale: 0.95 },
												show: { opacity: 1, y: 0, scale: 1 }
											}}
											transition={{ duration: 0.5 }}
										>
											<Suspense fallback={<div>Loading Videos...</div>}>
												<DemoVideoSection video={video} />
											</Suspense>
										</motion.div>
									))}
								</div>
							</AutoScrollContainer>
						</div>
					</section>
				)}

				{/* Statistics Section */}
				{statistics.length > 0 && (
					<section className="py-12 sm:py-16 bg-white dark:bg-gray-800">
						<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
							<div className="text-center">
								<h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
									Platform Statistics
								</h2>
								<p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
									Thousands of users rely on OpenBeam every day to transfer files securely. Our system is built to deliver consistent performance and dependable service.
								</p>
							</div>
							<div className="mt-8 flex flex-wrap lg:flex-row justify-between items-center gap-8 text-center">
								<Suspense fallback={<div>Loading Stats...</div>}>
									{statistics.map((stat, index) => (
										<StatisticCard key={index} stat={stat} index={index} />
									))}
								</Suspense>
							</div>
						</div>
					</section>
				)}

				{/* Testimonials Section */}
				{testimonials.length > 0 && (
					<section className="py-12 sm:py-16 bg-white dark:bg-gray-800 overflow-hidden">
						<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
							<div className="text-center">
								<h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
									Trusted by Many Users Worldwide
								</h2>
								<p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
									People choose OpenBeam because it saves time and makes file sharing simple. From students to professionals, our users depend on us for secure and reliable transfers.
								</p>
							</div>
							<div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
								<Suspense fallback={<div>Loading testimonials...</div>}>
									{testimonials.map((testimonial, index) => (
										<TestimonialCard key={index} testimonial={testimonial} index={index} />
									))}
								</Suspense>
							</div>
						</div>
					</section>
				)}

				
				<section className="py-12 sm:py-16 bg-white dark:bg-gray-800">
					<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
						<div className="text-center mb-8">
							<h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-white">
								Get Updates and Helpful Tips
							</h2>
							<p className="mt-4 max-w-2xl text-sm sm:text-base md:text-lg text-gray-600 dark:text-gray-300 mx-auto">
								Subscribe to receive useful articles, feature announcements, and practical advice about file management and online security. We respect your privacy and never send spam.
							</p>
						</div>
						<div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
							<NewsletterSignup
								variant="card"
								size="lg"
								centered
								onSubscribe={subscribeToNewsletter}
								title="Subscribe to our Newsletter"
								description="Get product updates, tips, and occasional promos. No spam, unsubscribe anytime."
							/>
						</div>
					</div>
				</section>

				{/* CTA Section (moved last) */}
				<section className="bg-primary-700 dark:bg-primary-900">
					<div className="max-w-7xl mx-auto py-8 px-2 sm:px-4 lg:py-12 lg:px-8 flex flex-col lg:flex-row lg:items-center lg:justify-between">
						<h2 className="font-extrabold tracking-tight text-white text-lg sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl leading-snug mb-6 lg:mb-0">
							<span className="block">Ready to Share Files Faster?</span>
							<span className="block text-primary-300 text-base sm:text-lg md:text-xl">
								Upload your first file today and experience a simple, secure way to send data online.
							</span>
						</h2>
						<div className="flex flex-col gap-3 sm:flex-row">
							<div className="inline-flex rounded-md shadow">
								<Link to={HeroContent?.ctaLink || "/upload"}>
									<Button
										size="lg"
										className="bg-white text-primary-700 hover:bg-gray-100 w-full sm:w-auto hover:scale-105 transition-transform duration-300 text-base sm:text-lg md:text-xl"
										leftIcon={<Upload size={20} />}
									>
										{HeroContent?.ctaText}
									</Button>
								</Link>
							</div>
							<div className="rounded-md shadow">
								<Link to="/signup">
									<Button
										variant="outline"
										size="lg"
										className="border-white text-white flex flex-col items-center text-center hover:bg-primary-600 w-full sm:w-auto hover:scale-105 transition-transform duration-300 text-base sm:text-lg md:text-xl"
									>
										Create Your Free Account
									</Button>
								</Link>
							</div>
						</div>
					</div>
				</section>
			</div>

			{/* Optional side smart-link banner */}
			{showSideBanner && (
				<motion.a
					href="https://omg10.com/4/10859845"
					target="_blank"
					rel="noreferrer noopener"
					initial={{ x: 160, opacity: 0 }}
					animate={{ x: 0, opacity: 1 }}
					transition={{ type: 'spring', stiffness: 260, damping: 22 }}
					className="fixed z-40 top-1/2 -translate-y-1/2 right-0 flex items-center group"
				>
					<button
						type="button"
						onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDismissBanner(); }}
						className="mr-1 rounded-l-full bg-gray-900/80 text-gray-200 text-[10px] px-1.5 py-1 hidden sm:inline-flex items-center justify-center hover:bg-gray-800/90"
					>
						×
					</button>
					<div className="rounded-l-2xl bg-primary-600 text-white shadow-xl pl-4 pr-3 py-3 flex flex-col justify-center gap-1 group-hover:bg-primary-700 transition-colors cursor-pointer">
						<span className="text-[10px] font-semibold uppercase tracking-widest opacity-80">
							Ad
						</span>
						<span className="text-xs sm:text-sm font-medium leading-snug">
							Visit our partner site for a special offer
						</span>
						<span className="text-[10px] sm:text-xs opacity-90 flex items-center gap-1">
							Opens external website
							<ArrowRight className="h-3 w-3" />
						</span>
					</div>
				</motion.a>
			)}
        </main>
    );
};

