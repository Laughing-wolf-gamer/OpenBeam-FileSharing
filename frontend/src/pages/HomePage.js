import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useScroll } from 'framer-motion';
import {
	lazy,
	useCallback,
	useMemo,
	useRef,
	Suspense,
	useState,
	useEffect
} from 'react';

import { useData } from '../contexts/DataContext';
import { useDispatch, useSelector } from 'react-redux';
// import { updateBookMark } from '../store-slice/blog-slice';
import SEOManager from '../hooks/SEOManager';
import useDragScroll from '../hooks/useDragScroll';
// import logger from '../utils/logger.utils';
import { useHomeData } from '../contexts/HomeDataContext';
import HeroUploadSection from '../components/home/HeroUploadSection';
// import PremiumUpgradeModal from '../common/PremiumUpgradeModal';

const WhyChooseUsSection = lazy(() =>
	import('../components/home/WhyChooseUsSection')
);

const HowItWorksSection = lazy(() =>
	import('../components/home/HowItWorksSection')
);

const BlogSection = lazy(() =>
	import('../components/home/BlogSection')
);


const StatisticsSection = lazy(() =>
	import('../components/home/StatisticsSection')
);

const TestimonialsSection = lazy(() =>
	import('../components/home/TestimonialsSection')
);

const FAQSection = lazy(() =>
	import('../components/home/FAQSection')
);

const NewsletterSection = lazy(() =>
	import('../components/home/NewsletterSection')
);

const CTASection = lazy(() =>
	import('../components/home/CTASection')
);

const HomePage = () => {
	const dispatch = useDispatch();
	const navigate = useNavigate();
	const[activeTabs,setActiveTabs] = useState("file");
	const [searchParams] = useSearchParams();
	const { HomePageContent } = useHomeData();
	const { featuredBlogs,subscribeToNewsletter } = useData();
	
	const scrollRef = useRef(null);

	useDragScroll(scrollRef);
	const updateActiveTabs = useCallback(
		(type) => {
			setActiveTabs(type);
		},
		[activeTabs]
	);
	const testimonials = useMemo(() => {
		return (
			HomePageContent?.Testimonials?.filter((t) => t.enable) || []
		);
	}, [HomePageContent]);

	const statistics = useMemo(() => {
		return (
			HomePageContent?.statistics?.filter((s) => s.enable) || []
		);
	}, [HomePageContent]);

	const howItWorks = useMemo(() => {
		return (
			HomePageContent?.howItWorks?.filter((h) => h.enable) || []
		);
	}, [HomePageContent]);

	const whyChooseUs = useMemo(() => {
		return (
			HomePageContent?.whyChooseUs?.filter((f) => f.enable) || []
		);
	}, [HomePageContent]);

	const howDemoVideos = useMemo(() => {
		return HomePageContent?.DemoVideos?.enable
			? HomePageContent?.DemoVideos
			: null;
	}, [HomePageContent]);

	const onTabKeyDown = useCallback(
		(e) => {
			const order = ['file', 'folder'];
			const idx = order.indexOf(
				// searchParams.get('tab') || 'file'
				activeTabs
			);

			if (e.key === 'ArrowRight') {
				e.preventDefault();
				updateActiveTabs(order[(idx + 1) % order.length]);
			} else if (e.key === 'ArrowLeft') {
				e.preventDefault();
				updateActiveTabs(
					order[(idx - 1 + order.length) % order.length]
				);
			}
		},
		[activeTabs, updateActiveTabs]
	);
	return (
		<main className="relative isolate bg-gray-50 dark:bg-gray-900 w-full min-h-screen">
			<SEOManager
				pageType="website"
				title="Share Large Files Online up to 100GB | OpenBeam"
				description="Share files up to 100GB online with OpenBeam. Send files without an account, protect links with passwords, set link expiry, and upload folders securely."
				keywords={[
					"share large files online up to 100GB",
					"send large files without creating an account",
					"secure file sharing with password protected links",
					"temporary file transfer with expiring download links",
					"upload and share folders online",
					"browser based large file transfer",
					"free large file sharing for videos and documents",
					"send project files securely to clients"
				]}
			/>
			<HeroUploadSection
				HeroContent={HomePageContent?.HeroContent}
				scrollRef={scrollRef}
				activeTabs={activeTabs}
				updateActiveTabs={updateActiveTabs}
				onTabKeyDown={onTabKeyDown}
			/>
			<nav
				aria-label="Explore OpenBeam"
				className="mx-auto grid max-w-7xl gap-4 px-6 pb-10 sm:grid-cols-2 lg:grid-cols-3"
			>
				<Link
					to="/upload"
					className="rounded-lg border border-gray-200 bg-white p-4 text-gray-900 hover:border-primary-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
				>
					<span className="block font-semibold">Upload and share files</span>
					<span className="mt-1 block text-sm text-gray-600 dark:text-gray-300">
						Send large files with secure, shareable links.
					</span>
				</Link>
				<Link
					to="/folder-upload"
					className="rounded-lg border border-gray-200 bg-white p-4 text-gray-900 hover:border-primary-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
				>
					<span className="block font-semibold">Share folders</span>
					<span className="mt-1 block text-sm text-gray-600 dark:text-gray-300">
						Upload a folder and share its contents in one go.
					</span>
				</Link>
				<Link
					to="/pricing"
					className="rounded-lg border border-gray-200 bg-white p-4 text-gray-900 hover:border-primary-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
				>
					<span className="block font-semibold">View plans and pricing</span>
					<span className="mt-1 block text-sm text-gray-600 dark:text-gray-300">
						Compare OpenBeam plans and available features.
					</span>
				</Link>
				<Link
					to="/faq"
					className="rounded-lg border border-gray-200 bg-white p-4 text-gray-900 hover:border-primary-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
				>
					<span className="block font-semibold">File sharing FAQs</span>
					<span className="mt-1 block text-sm text-gray-600 dark:text-gray-300">
						Get answers about uploads, access, and sharing.
					</span>
				</Link>
				<Link
					to="/blog"
					className="rounded-lg border border-gray-200 bg-white p-4 text-gray-900 hover:border-primary-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
				>
					<span className="block font-semibold">OpenBeam blog</span>
					<span className="mt-1 block text-sm text-gray-600 dark:text-gray-300">
						Read product news, tips, and file-sharing guides.
					</span>
				</Link>
				<Link
					to="/about"
					className="rounded-lg border border-gray-200 bg-white p-4 text-gray-900 hover:border-primary-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
				>
					<span className="block font-semibold">About OpenBeam</span>
					<span className="mt-1 block text-sm text-gray-600 dark:text-gray-300">
						Learn more about the file-sharing platform.
					</span>
				</Link>
			</nav>
			<section className="max-w-7xl sr-only mx-auto px-6 py-20">
				<h2 className="text-4xl font-bold mb-6">
					Secure Large File Sharing Platform
				</h2>

				<p className="mb-4">
					OpenBeam is a browser-based file sharing platform that
					allows users to upload and transfer large files up to
					100GB securely using temporary expiring links.
				</p>

				<p className="mb-4">
					The platform supports password protected sharing,
					folder uploads, media previews, and fast delivery
					without requiring complex desktop software.
				</p>

				<p className="mb-4">
					OpenBeam is designed for developers, creators,
					students, teams, and businesses that need a reliable
					and privacy-focused way to share project assets,
					videos, documents, and large media files online.
				</p>

				<h3 className="text-2xl font-semibold mt-10 mb-4">
					Key Features
				</h3>

				<ul className="list-disc pl-6 space-y-2">
					<li>Upload files up to 100GB</li>
					<li>Temporary expiring download links</li>
					<li>Password protected sharing</li>
					<li>Folder upload support</li>
					<li>Fast browser-based transfers</li>
					<li>Preview support for media files</li>
					<li>No software installation required</li>
				</ul>
			</section>
			{/* BELOW THE FOLD */}
			<div className="relative z-10">
				<Suspense fallback={<div className="py-10 text-center text-gray-500">
					Loading content...
				</div>}>
					<HowItWorksSection howItWorks={howItWorks} />

					<WhyChooseUsSection whyChooseUs={whyChooseUs} />

					<BlogSection
						featuredBlogs={featuredBlogs}
						navigate={navigate}
					/>

					{/* <DemoVideosSectionWrapper
						howDemoVideos={howDemoVideos}
						scrollRef={scrollRef}
					/> */}

					<StatisticsSection statistics={statistics} />

					<TestimonialsSection testimonials={testimonials} />

					<FAQSection />

					<NewsletterSection
						subscribeToNewsletter={subscribeToNewsletter}
					/>

					<CTASection
						HeroContent={HomePageContent?.HeroContent}
					/>
				</Suspense>
			</div>			
		</main>
	);
};


export default HomePage;