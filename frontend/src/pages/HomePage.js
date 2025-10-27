import { useEffect, useState, Suspense, lazy } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Upload, ArrowRight, Bookmark, File, Cloud, FolderOpen, Share2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useData } from '../contexts/DataContext';
import { useSettings } from '../contexts/SettingContext';
import { useDispatch } from 'react-redux';
import { incrementMetric, updateBookMark } from '../store-slice/blog-slice';
import { trackClick } from '../utils/analytics';
import DemoVideoSection from '../components/home/DemoVideoSection';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL } from '../config';
import NewsletterSignup from '../components/common/NewsletterSignup';

import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import LoadingSpinner from '../components/overlays/LoadingSpinner';

const FeatureCard = lazy(() => import("../components/home/FeatureCard"));
const StatisticCard = lazy(() => import("../components/home/StatisticCard"));
const TestimonialCard = lazy(() => import("../components/home/TestimonialCard"));
const SimpleFileUploader = lazy(() => import("../components/layouts/SimpleFileUploader"));

const containerVariants = {
	hidden: { opacity: 0 },
	show: { opacity: 1, transition: { staggerChildren: 0.2 } },
};

export const HomePage = () => {
	const dispatch = useDispatch();
	const navigate = useNavigate();
	const { isLoading, HomePageContent, featuredBlogs } = useData();
	const { Setting, subscribeToNewsletter } = useSettings();

	const [HeroContent, setHeroContent] = useState({});
	const [Testimonials, setTestimonials] = useState([]);
	const [whyChooseUs, setWhyChooseUs] = useState([]);
	const [statistics, setStatistics] = useState([]);
	const [howItWorks, setHowItWorks] = useState([]);
	const [howDemoVideos, setHowDemoVideos] = useState(null);
	const [mounted, setMounted] = useState(false);

	const toggleBookmark = id => dispatch(updateBookMark(id));
	/* const like = id => {
		dispatch(incrementMetric({ id, field: 'likes' }));
		trackClick('content.like', { id });
	}; */

	useEffect(() => {
		setMounted(true); // ensure decorative items load after hydration
		if (HomePageContent) {
			setHeroContent(HomePageContent?.HeroContent);
			setTestimonials(HomePageContent?.Testimonials.filter(t => t.enable));
			setWhyChooseUs(HomePageContent?.whyChooseUs.filter(f => f.enable));
			setStatistics(HomePageContent?.statistics.filter(s => s.enable));
			setHowItWorks(HomePageContent?.howItWorks.filter(h => h.enable));
			setHowDemoVideos(HomePageContent?.DemoVideos?.enable ? HomePageContent?.DemoVideos : null);
		}
	}, [HomePageContent]);

	if (isLoading || !HomePageContent) {
		return <LoadingSpinner />;
	}
    return (
        <main className="bg-gray-50 dark:bg-gray-900 w-full min-h-screen">
			<SEOManager
				canonical={`${CLIENT_URL}/`}
			/>
			{/* Hero Section */}
			<section
				className="relative min-h-[95vh] pt-12 flex flex-col justify-center items-center overflow-hidden bg-gradient-to-br from-primary-50 via-white to-primary-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900"
			>
				{/* Gradient Orbs (lazy after hydration) */}
				{mounted && (
					<>
						<div className="absolute -top-40 -left-40 w-96 h-96 bg-gradient-to-r from-pink-400 to-purple-500 rounded-full blur-3xl opacity-30 animate-pulse"></div>
						<div className="absolute top-20 -right-20 w-80 h-80 bg-gradient-to-r from-blue-400 to-cyan-400 rounded-full blur-3xl opacity-30 animate-pulse delay-1000"></div>
						<div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-gradient-to-r from-green-400 to-teal-500 rounded-full blur-3xl opacity-20 animate-pulse delay-2000"></div>
					</>
				)}

				{/* Floating Icons (lazy after hydration) */}
				{mounted && (
					<>
						<Upload className="floating-icon left-[10%] top-[20%] text-primary-500 opacity-30 absolute" size={52} />
						<File className="floating-icon right-[15%] top-[30%] text-pink-500 opacity-30 absolute" size={48} />
						<Cloud className="floating-icon left-[20%] bottom-[25%] text-cyan-500 opacity-30 absolute" size={56} />
					</>
				)}

				{/* Hero Content */}
				<div className="relative z-10 w-full max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
					{/* Left Column — Text Content */}
					<div className="text-center lg:text-left flex flex-col items-center lg:items-start">
						<h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-gray-900 dark:text-white leading-tight mb-6">
							<span className="block mb-2">
								{HeroContent?.title}
							</span>
							<span className="block text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 text-transparent bg-clip-text animate-gradient-x">
								{HeroContent?.subtitle}
							</span>
						</h1>


						<motion.p
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.8 }}
							className="mt-3 text-base sm:text-lg md:text-xl text-gray-600 dark:text-gray-300 max-w-xl"
						>
							{HeroContent?.description}
						</motion.p>

						<motion.div
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.8 }}
							className="mt-8 flex flex-col items-center lg:items-start gap-5 w-full"
						>
							{/* Primary CTA */}
							<Link to={HeroContent?.ctaLink || "/upload"} className="w-full sm:w-auto">
								<Button
									size="lg"
									className="group relative w-full sm:w-auto px-8 py-4 text-lg font-semibold rounded-2xl 
									bg-gradient-to-r from-primary-600 via-pink-500 to-red-500 text-white shadow-xl 
									transition-all duration-300 hover:shadow-2xl hover:scale-105 overflow-hidden"
									leftIcon={<Upload size={22} className="transition-transform group-hover:-translate-y-2" />}
								>
									<span className="relative z-10">
										{HeroContent?.ctaText || "Upload Files Instantly"}
									</span>
									<div className="absolute inset-0 bg-gradient-to-r from-pink-600 to-primary-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl"></div>
								</Button>
							</Link>

							{/* Secondary Options */}
							<div className="w-full sm:w-auto flex flex-col sm:flex-row sm:flex-wrap gap-3 justify-center lg:justify-start">
								<Link to="/folder-upload" aria-label="Upload a folder" className="flex-1 sm:flex-none">
									<Button
										variant="outline"
										size="lg"
										className="w-full border-gray-300 dark:border-gray-600 hover:border-primary-500 hover:text-primary-500 transition-colors rounded-xl"
										leftIcon={<FolderOpen size={20} />}
									>
										Upload Folder
									</Button>
								</Link>
								<Link to="/live-room" aria-label="Create a real-time sharing room" className="flex-1 sm:flex-none">
									<Button
										variant="outline"
										size="lg"
										className="w-full border-gray-300 dark:border-gray-600 hover:border-pink-500 hover:text-pink-500 transition-colors rounded-xl"
										leftIcon={<Share2 size={20} />}
									>
										Live Share
									</Button>
								</Link>
							</div>

							{/* Info Line */}
							<p className="mt-2 text-sm text-gray-500 dark:text-gray-400 text-center lg:text-left">
								🚀 No registration needed — share up to{" "}
								<span className="font-semibold text-primary-600 dark:text-primary-400">
									{Setting?.maximumUploadSizeOffline}GB
								</span>{" "}
								without signing up.
							</p>
						</motion.div>

					</div>

					{/* Right Column — File Uploader */}
					<motion.div
						initial={{ opacity: 0, x: 30 }}
						animate={{ opacity: 1, x: 0 }}
						transition={{ duration: 1 }}
						className="w-full flex justify-center"
					>
						<div className="w-full max-w-sm sm:max-w-md md:max-w-lg">
							<Suspense fallback={<div className="min-h-[300px] sm:min-h-[420px] flex items-center justify-center w-full">Loading uploader...</div>}>
								<SimpleFileUploader />
							</Suspense>
						</div>
					</motion.div>
				</div>

				<div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-b from-transparent to-gray-50 dark:to-gray-900 pointer-events-none"></div>
			</section>

			{/* Why Choose Us Section */}
			{whyChooseUs.length > 0 && (
				<section className="py-12 sm:py-16 bg-white dark:bg-gray-800">
					<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
						<div className="text-center">
							<h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
								Why choose OpenBeam?
							</h3>
							<p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
								Simple, secure, and lightning-fast file sharing without compromises.
							</p>
						</div>
						<div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-8">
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
                <section className="py-12 sm:py-16 bg-gray-50 dark:bg-gray-900">
                    <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
                        <div className="text-center">
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
                                How It Works
                            </h2>
                            <p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
                                Sharing files has never been easier. Just four simple steps.
                            </p>
                        </div>
                        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-5">
                            {howItWorks.map((step, index) => (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    whileHover={{ scale: 1.04, boxShadow: '0 8px 32px rgba(99,102,241,0.12)' }}
                                    transition={{ duration: 0.5, delay: index * 0.1 }}
                                    viewport={{ once: true }}
                                    className="flex flex-col rounded-lg shadow-lg overflow-hidden bg-white dark:bg-gray-800 cursor-pointer"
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
                        <motion.div className="flex flex-wrap items-center justify-center gap-6" variants={containerVariants} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.2 }}>
                            {howDemoVideos.demoVideos?.length > 0 &&
                                howDemoVideos.demoVideos.map((video, index) => (
                                    <motion.div key={index} variants={{ hidden: { opacity: 0, y: 40, scale: 0.95 }, show: { opacity: 1, y: 0, scale: 1 } }} transition={{ duration: 0.5, ease: "easeOut" }}>
                                        <DemoVideoSection video={video} />
                                    </motion.div>
                                ))}
                        </motion.div>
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
                                Real-time insights into how OpenBeam is helping people share files every day.
                            </p>
                        </div>
                        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-center">
                            <Suspense fallback={<div>Loading Stats...</div>}>
                                {[...statistics].sort((a, b) => a.order - b.order).map((stat, index) => (
                                    <StatisticCard key={index} stat={stat} index={index} />
                                ))}
                            </Suspense>
                        </div>
                    </div>
                </section>
            )}

            {/* Testimonials Section */}
            {Testimonials.length > 0 && (
                <section className="py-12 sm:py-16 bg-white dark:bg-gray-800 overflow-hidden">
                    <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
                        <div className="text-center">
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
                                Trusted by thousands
                            </h2>
                            <p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
                                See what our users have to say about OpenBeam.
                            </p>
                        </div>
                        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <Suspense fallback={<div>Loading testimonials...</div>}>
                                {Testimonials.map((testimonial, index) => (
                                    <TestimonialCard key={index} testimonial={testimonial} index={index} />
                                ))}
                            </Suspense>
                        </div>
                    </div>
                </section>
            )}

            {/* Blog Section */}
            <section className="py-12 sm:py-16 bg-gray-50 dark:bg-gray-900">
                <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
                    <div className="text-center mb-8">
                        <h2 className="text-2xl sm:3xl font-extrabold text-gray-900 dark:text-white">
                            Latest Blog Posts
                        </h2>
                        <p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
                            Tips, updates, and stories from the OpenBeam team.
                        </p>
                    </div>
                    <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                        {featuredBlogs.length > 0 ? (
                            featuredBlogs.map((blog, idx) => (
                                <motion.div
                                    key={blog._id || idx}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.5, delay: idx * 0.1 }}
                                    viewport={{ once: true }}
                                    className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden flex flex-col"
									data-discover="true"
  									aria-label={`Read blog: ${blog.title} - ${blog.excerpt}`}
                                >
                                    <div className="p-6 flex-1 flex flex-col">
										<div className="relative aspect-video">
											<Link 
												to={`/blog/${blog.slug}`}
												aria-label={`Read blog: ${blog.title}`}
											>
												<LazyLoadImage 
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
                                            <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white mb-2 line-clamp-2 hover:text-primary-600 transition-colors">
                                                {blog.title}
                                            </h2>
                                        </button>
                                        <p className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm mb-4 line-clamp-3">
                                            {blog.excerpt}
                                        </p>
                                        <div className="flex items-center justify-between mt-auto">
                                            <div className="flex items-center gap-2">
                                                <LazyLoadImage
                                                    src={blog.author.avatar}
                                                    alt={blog.author.name || "Author-Avatar"}
                                                    className="h-6 w-6 sm:h-7 sm:w-7 rounded-full"
                                                />
                                                <span className="text-xs text-gray-500 dark:text-gray-400">{blog.author.name}</span>
                                            </div>
                                            <span className="text-xs text-gray-400 dark:text-gray-500">
                                                {new Date(blog.createdAt).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </div>
                                </motion.div>
                            ))
                        ) : (
                            <div className="col-span-full text-center text-gray-500 dark:text-gray-400 py-12">
                                No blog posts available yet.
                            </div>
                        )}
                    </div>
                    <div className="mt-8 flex justify-center">
                        <Link to="/blog">
                            <Button variant="primary" size="lg" leftIcon={<ArrowRight className="h-5 w-5" />}>
                                View All Blogs
                            </Button>
                        </Link>
                    </div>
                </div>
            </section>

            {/* Newsletter Section */}
            <section className="py-12 sm:py-16 bg-white dark:bg-gray-800">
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
            </section>

            {/* CTA Section (moved last) */}
            <section className="bg-primary-700 dark:bg-primary-900">
				<div className="max-w-7xl mx-auto py-8 px-2 sm:px-4 lg:py-12 lg:px-8 flex flex-col lg:flex-row lg:items-center lg:justify-between">
					<h2 className="font-extrabold tracking-tight text-white text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl leading-snug mb-6 lg:mb-0">
						<span className="block">Ready to get started?</span>
						<span className="block text-primary-300">
							Share your first file today.
						</span>
					</h2>
					<div className="flex flex-col gap-3 sm:flex-row">
						<div className="inline-flex rounded-md shadow">
							<Link to={HeroContent?.ctaLink || "/upload"}>
								<Button
									size="lg"
									className="bg-white text-primary-700 hover:bg-gray-100 w-full sm:w-auto hover:scale-105 transition-transform duration-300"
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
									className="border-white text-white flex flex-col items-center text-center hover:bg-primary-600 w-full sm:w-auto hover:scale-105 transition-transform duration-300"
								>
									Create a Free OpenBeam Account
								</Button>
							</Link>
						</div>
					</div>
				</div>
			</section>
        </main>
    );
};

