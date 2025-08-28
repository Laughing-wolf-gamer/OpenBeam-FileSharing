import { useEffect, useState, Suspense, lazy } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Upload, ArrowRight, Bookmark } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useData } from '../contexts/DataContext';
import { useSettings } from '../contexts/SettingContext';
import { useDispatch } from 'react-redux';
import { incrementMetric, updateBookMark } from '../store-slice/blog-slice';
import { trackClick } from '../utils/analytics';
import SimpleFileUploader from '../components/layouts/SimpleFileUploader';
import { useAuth } from '../contexts/AuthContext';
import DemoVideoSection from '../components/home/DemoVideoSection';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL } from '../config';

import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import { useVisitorEngagement } from '../hooks/useVisitorEngagement';


const FeatureCard = lazy(() => import("../components/home/FeatureCard"));
const StatisticCard = lazy(() => import("../components/home/StatisticCard"));
const TestimonialCard = lazy(() => import("../components/home/TestimonialCard"));

const containerVariants = {
	hidden: { opacity: 0 },
	show: {
		opacity: 1,
		transition: {
			staggerChildren: 0.2, // delay between each child
		},
	},
};

export const HomePage = () => {
	const dispatch = useDispatch();
	const navigate = useNavigate();
	const location = useLocation();
	const {user} = useAuth();
    const { isLoading,HomePageContent,featuredBlogs } = useData();

	const{Setting} = useSettings();

    const [HeroContent, setHeroContent] = useState({});
    const [Testimonials, setTestimonials] = useState([]);
    const [whyChooseUs, setWhyChooseUs] = useState([]);
    const [statistics, setStatistics] = useState([]);
    const [howItWorks, setHowItWorks] = useState([]);
    const [howDemoVideos, setHowDemoVideos] = useState({});
	const toggleBookmark = id => dispatch(updateBookMark(id));

	const like = id => {
		dispatch(incrementMetric({ id, field: 'likes' }));
		trackClick('content.like', { id });
	};
	

    useEffect(() => {
        if (HomePageContent) {
            setHeroContent(HomePageContent?.HeroContent);
            setTestimonials(HomePageContent?.Testimonials.filter(t => t.enable));
            setWhyChooseUs(HomePageContent?.whyChooseUs.filter(f => f.enable));
            setStatistics(HomePageContent?.statistics.filter(s => s.enable));
            setHowItWorks(HomePageContent?.howItWorks.filter(h => h.enable));
			setHowDemoVideos(HomePageContent?.DemoVideos.enable ? HomePageContent?.DemoVideos : null);
        }
    }, [HomePageContent]);
	useVisitorEngagement();

	if(isLoading){
		return <LoadingSpinner/>
	}
    return (

        <div className="bg-gray-50 dark:bg-gray-900">
			<SEOManager
				title={HeroContent?.title || "Openbeam – Secure File Sharing Made Simple"}
				description={HeroContent?.description || "Share files online securely with Openbeam. Enjoy end-to-end encryption, ephemeral file delivery, and fast performance optimized for privacy and security."}
				keywords="secure file sharing, encrypted file transfer, online file sharing, private file sharing, ephemeral file delivery, Openbeam"
				canonical={`${CLIENT_URL}/`}
			/>

            {/* Hero Section */}
            <section className="pt-16 pb-24 sm:pt-24 sm:pb-32 bg-white dark:bg-gray-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="lg:grid lg:grid-cols-12 lg:gap-8">
                        <div className="sm:text-center md:max-w-2xl md:mx-auto lg:col-span-6 lg:text-left">
                            <motion.h1
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5 }}
                                className="text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-5xl md:text-6xl"
                            >
                                <span className="block">{HeroContent?.title}</span>
                                <span className="block text-primary-600 dark:text-primary-500">{HeroContent?.subtitle}</span>
                            </motion.h1>
                            <motion.p
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, delay: 0.1 }}
                                className="mt-6 text-xl text-gray-600 dark:text-gray-300"
                            >
                                {HeroContent?.description}
                            </motion.p>
							
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, delay: 0.2 }}
                                className="mt-8 sm:max-w-lg sm:mx-auto sm:text-center lg:text-left lg:mx-0"
                            >
                                <Link to={HeroContent?.ctaLink || '/upload'}>
                                    <Button size="lg" className="w-full sm:w-auto" leftIcon={<Upload size={20} />}>
                                        {HeroContent?.ctaText}
                                    </Button>
                                </Link>
                                <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                                    No registration required. Free for files up to {Setting?.maximumUploadSizeOffline}GB.
                                </p>
								<motion.a
									href="https://www.producthunt.com/products/open-beam-files-sharing-upto-50gb?embed=true&utm_source=badge-featured&utm_medium=badge&utm_source=badge-openbeam&#0045;free&#0045;file&#0045;sharing&#0045;up&#0045;to&#0045;50gb"
									target="_blank"
									rel="noopener noreferrer"
									initial={{ opacity: 0, y: 10 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{ duration: 0.6, delay: 0.3 }}
									className="mt-6 inline-flex items-center justify-center"
									whileHover={{
										scale: 1.05,
										boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
									}}
								>
									<div className="rounded-xl bg-white dark:bg-gray-800 p-2 shadow-md border border-gray-200 dark:border-gray-700">
										<LazyLoadImage
											effect="blur"
											src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1008169&theme=light"
											alt="OpenBeam – Free File Sharing up to 50GB | Product Hunt"
											className="h-12 w-auto"
										/>
									</div>
								</motion.a>

                            </motion.div>
							
                        </div>
                        <div className="mt-12 relative sm:max-w-lg sm:mx-auto lg:mt-0 lg:max-w-none lg:mx-0 lg:col-span-6 lg:flex lg:items-center">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.6 }}
                                className="relative mx-auto w-full rounded-lg shadow-lg lg:max-w-md"
                            >
                                <div className="relative block w-full bg-white dark:bg-gray-800 rounded-lg overflow-hidden">
                                    <LazyLoadImage
                                        className="w-full"
                                        src={HeroContent?.backgroundImageWebp || HeroContent?.backgroundImage}
                                        alt={HeroContent?.backgroundImageAlt || "Secure file sharing with end-to-end encryption"}
                                        effect="blur"
                                        loading="eager"
                                        fetchpriority="high"
                                        placeholderSrc={HeroContent?.backgroundImagePlaceholder || undefined}
                                        srcSet={HeroContent?.backgroundImageSrcSet || `${HeroContent?.backgroundImageWebp || HeroContent?.backgroundImage} 853w`}
                                        sizes="(max-width: 600px) 100vw, 570px"
                                    />
									
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end">
                                        <div className="p-6">
                                            <h2 className="text-white text-xl font-bold">
												Share Files Instantly – Securely Up to 100GB
											</h2>
											<p className="text-white/80 mt-1">
												Fast transfers with end-to-end encryption you can trust
											</p>
                                        </div>
                                    </div>
									<div className="absolute inset-0 flex items-center justify-center pointer-events-auto">
										<motion.div
											initial={{ scale: 0.9, opacity: 0 }}
											animate={{ scale: 1, opacity: 1 }}
											transition={{ type: "spring", stiffness: 200, damping: 15 }}
											whileHover={{
												scale: 1.1,
												boxShadow: "0px 0px 25px rgba(59, 130, 246, 0.6)",
											}}
											whileTap={{ scale: 0.95 }}
										>
											<Button
												onClick={() => {
													if(user){
														navigate("/upload")
													}else{
														navigate("/login", { state: { from: location } })
													}
												}}
												size="lg"
												className="bg-gradient-to-r from-primary-500 to-primary-700 text-white font-semibold rounded-full shadow-lg px-10 py-3 relative overflow-hidden"
											>
												<motion.span
													className="absolute inset-0 bg-gradient-to-r from-primary-300 to-primary-500 h-full w-full"
													initial={{ x: "-100%" }}
													animate={{ x: "100%" }}
													transition={{
														repeat: Infinity,
														duration: 2,
														ease: "linear",
													}}
												/>
												<span className="relative z-10">
													{!user ? "Register Now - Get 100 GB for Upload Space" : "You Got 100 GB for Upload Space! Wana Try?"}
												</span>
											</Button>
										</motion.div>
									</div>

                                </div>
                            </motion.div>
                        </div>
                    </div>
                </div>
            </section>

			<section className="pt-16 pb-24 sm:pt-24 sm:pb-32 bg-white dark:bg-gray-800">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="text-center mb-8">
						<h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
							File Sharing Made Effortless
						</h1>
						<p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 mx-auto">
							Drag. Drop. Done. Share your files in seconds with zero friction and maximum security.
						</p>
					</div>
					<SimpleFileUploader/>
				</div>
			</section>
			
			{/* How It Works Section */}
            {howItWorks.length > 0 && (
                <section className="py-16 bg-gray-50 dark:bg-gray-900">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="text-center">
                            <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
                                How It Works
                            </h2>
                            <p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 mx-auto">
                                Sharing files has never been easier. Just four simple steps.
                            </p>
                        </div>
                        <div className="mt-16 max-w-lg mx-auto grid gap-5 lg:grid-cols-4 lg:max-w-none">
                            {howItWorks.map((step, index) => (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.5, delay: index * 0.1 }}
                                    viewport={{ once: true }}
                                    className="flex flex-col rounded-lg shadow-lg overflow-hidden"
                                >
                                    <div className="flex-1 bg-white dark:bg-gray-800 p-6 flex flex-col justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center">
                                                <span className="h-10 w-10 rounded-full bg-primary-500 flex items-center justify-center text-white text-lg font-bold">
                                                    {index + 1}
                                                </span>
                                                <p className="ml-3 text-xl font-semibold text-gray-900 dark:text-white">{step.title}</p>
                                            </div>
                                            <p className="mt-4 text-base text-gray-600 dark:text-gray-300">{step.description}</p>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </section>
            )}
			{howDemoVideos?.enable && (
				<section className="py-16 bg-white dark:bg-gray-800">
					<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
						{/* Section Heading */}
						<motion.div
							className="text-center mb-8"
							initial={{ opacity: 0, y: 20 }}
							whileInView={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.6 }}
							viewport={{ once: true }}
						>
							<h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
								{howDemoVideos.title}
							</h1>
							<p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 mx-auto">
								{howDemoVideos.description}
							</p>
						</motion.div>

						{/* Videos Grid */}
						<motion.div
							className="flex flex-row w-full flex-wrap items-center justify-center gap-8"
							variants={containerVariants}
							initial="hidden"
							whileInView="show"
							viewport={{ once: true, amount: 0.2 }}
						>
						{howDemoVideos.demoVideos?.length > 0 &&
							howDemoVideos.demoVideos.map((video, index) => (
								<motion.div
									key={index}
									variants={{
										hidden: { opacity: 0, y: 40, scale: 0.95 },
										show: { opacity: 1, y: 0, scale: 1 },
									}}
									transition={{ duration: 0.5, ease: "easeOut" }}
								>
									<DemoVideoSection video={video} />
								</motion.div>
							))}
						</motion.div>
					</div>
				</section>
			)}

            {/* Why Choose Us Section */}
            {whyChooseUs.length > 0 && (
                <section className="py-16 bg-white dark:bg-gray-800">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="text-center">
                            <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
                                Why choose OpenBeam?
                            </h1>
                            <p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 mx-auto">
                                Simple, secure, and lightning-fast file sharing without compromises.
                            </p>
                        </div>
                        <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
							<Suspense fallback={<div>Loading Features...</div>}>
								{whyChooseUs.map((feature, index) => <FeatureCard key={index} feature={feature} index={index} />)}
							</Suspense>
                        </div>
                    </div>
                </section>
            )}



            {/* Statistics Section */}
            {statistics.length > 0 && (
                <section className="py-16 bg-white dark:bg-gray-800">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="text-center">
                            <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
                                Platform Statistics
                            </h1>
                            <p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 mx-auto">
                                Real-time insights into how OpenBeam is helping people share files every day.
                            </p>
                        </div>
                        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 text-center">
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
                <section className="py-16 bg-white dark:bg-gray-800 overflow-hidden">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="text-center">
                            <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
                                Trusted by thousands
                            </h2>
                            <p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 mx-auto">
                                See what our users have to say about OpenBeam.
                            </p>
                        </div>
                        <div className="mt-16 grid gap-8 lg:grid-cols-4">
                            <Suspense fallback={<div>Loading testimonials...</div>}>
                                {Testimonials.map((testimonial, index) => (
                                    <TestimonialCard key={index} testimonial={testimonial} index={index} />
                                ))}
                            </Suspense>
                        </div>
                    </div>
                </section>
            )}

            {/* CTA Section */}
            <section className="bg-primary-700 dark:bg-primary-900">
				<div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:py-16 lg:px-8 lg:flex lg:items-center lg:justify-between">
					
					{/* Text Content */}
					<h2 className="font-extrabold tracking-tight text-white text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl leading-snug">
						<span className="block">Ready to get started?</span>
						<span className="block text-primary-300">
							Share your first file today.
						</span>
					</h2>

					{/* CTA Buttons */}
					<div className="mt-8 flex flex-col gap-3 sm:flex-row lg:mt-0 lg:flex-shrink-0">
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
									Create a Free File Sharing Account
								</Button>
							</Link>
						</div>
					</div>
				</div>
			</section>

            {/* Blog Section */}
            <section className="py-16 bg-gray-50 dark:bg-gray-900">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-12">
                        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
                            Latest Blog Posts
                        </h1>
                        <p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 mx-auto">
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
                                            <h1 className="text-lg font-bold text-gray-900 dark:text-white mb-2 line-clamp-2 hover:text-primary-600 transition-colors">
                                                {blog.title}
                                            </h1>
                                        </button>
                                        <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-3">
                                            {blog.excerpt}
                                        </p>
                                        <div className="flex items-center justify-between mt-auto">
                                            <div className="flex items-center gap-2">
                                                <LazyLoadImage
                                                    src={blog.author.avatar}
                                                    alt={blog.author.name || "Author-Avatar"}
                                                    className="h-7 w-7 rounded-full"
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
                    <div className="mt-10 flex justify-center">
                        <Link to="/blog">
                            <Button variant="primary" size="lg" leftIcon={<ArrowRight className="h-5 w-5" />}>
                                View All Blogs
                            </Button>
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
};

