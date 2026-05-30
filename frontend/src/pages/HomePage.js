import { useNavigate, useSearchParams } from 'react-router-dom';
import { useScroll, useTransform } from 'framer-motion';
import {
	lazy,
	useCallback,
	useMemo,
	useRef,
	Suspense
} from 'react';

import { useData } from '../contexts/DataContext';
import { useSettings } from '../contexts/SettingContext';
import { useDispatch } from 'react-redux';
import { updateBookMark } from '../store-slice/blog-slice';
import SEOManager from '../hooks/SEOManager';
import useDragScroll from '../hooks/useDragScroll';
import logger from '../utils/logger.utils';
import { useHomeData } from '../contexts/HomeDataContext';
import HeroUploadSection from '../components/home/HeroUploadSection';

const WhyChooseUsSection = lazy(() =>
	import('../components/home/WhyChooseUsSection')
);

const HowItWorksSection = lazy(() =>
	import('../components/home/HowItWorksSection')
);

const BlogSection = lazy(() =>
	import('../components/home/BlogSection')
);

const DemoVideosSectionWrapper = lazy(() =>
	import('../components/home/DemoVideosSectionWrapper')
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

export const HomePage = () => {
	const dispatch = useDispatch();
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const { HomePageContent } = useHomeData();
	const { featuredBlogs } = useData();
	const { subscribeToNewsletter } = useSettings();

	const scrollRef = useRef(null);

	useDragScroll(scrollRef);

	const { scrollY } = useScroll();

	// Transform animations (safe defaults)
	const blob1Y = useTransform(scrollY, [0, 600], [0, 120]);
	const blob2Y = useTransform(scrollY, [0, 600], [0, 180]);
	const blob3Y = useTransform(scrollY, [0, 600], [0, 240]);
	const icon1Y = useTransform(scrollY, [0, 600], [0, 80]);
	const icon2Y = useTransform(scrollY, [0, 600], [0, 100]);
	const icon3Y = useTransform(scrollY, [0, 600], [0, 120]);

	const toggleBookmark = useCallback(
		(id) => dispatch(updateBookMark(id)),
		[dispatch]
	);

	const updateActiveTabs = useCallback(
		(type) => {
			const params = new URLSearchParams(searchParams);
			params.set('tab', type);
			navigate(`?${params.toString()}`, { replace: true });
		},
		[navigate, searchParams]
	);

	const activeTabs = useMemo(() => {
		return searchParams.get('tab') || 'file';
	}, [searchParams]);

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
				searchParams.get('tab') || 'file'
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
		[searchParams, updateActiveTabs]
	);
	return (
		<main className="relative isolate bg-gray-50 dark:bg-gray-900 w-full min-h-screen">
			<SEOManager
				pageType="website"
				title="OpenBeam - Secure 100GB File Sharing Platform"
				description="OpenBeam lets users securely upload and share files up to 100GB with expiring links, password protection, media previews, folder uploads, and fast browser-based transfers."
				keywords={[
					"secure file sharing",
					"100GB file upload",
					"temporary file sharing",
					"large file transfer",
					"password protected links",
					"browser based file transfer",
					"folder upload",
					"media sharing",
					"project asset hosting",
					"privacy focused file sharing"
				]}
			/>

			<HeroUploadSection
				HeroContent={HomePageContent?.HeroContent}
				blob1Y={blob1Y}
				blob2Y={blob2Y}
				blob3Y={blob3Y}
				icon1Y={icon1Y}
				icon2Y={icon2Y}
				icon3Y={icon3Y}
				scrollRef={scrollRef}
				activeTabs={activeTabs}
				updateActiveTabs={updateActiveTabs}
				onTabKeyDown={onTabKeyDown}
			/>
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
						toggleBookmark={toggleBookmark}
						navigate={navigate}
					/>

					<DemoVideosSectionWrapper
						howDemoVideos={howDemoVideos}
						scrollRef={scrollRef}
					/>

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
