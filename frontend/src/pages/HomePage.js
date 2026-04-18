import { useNavigate, useSearchParams } from 'react-router-dom';
import { useScroll, useTransform } from 'framer-motion';
import { useEffect, useState, lazy, useCallback, useMemo, useRef } from 'react';

import { useData } from '../contexts/DataContext';
import { useSettings } from '../contexts/SettingContext';
import { useDispatch } from 'react-redux';
import { updateBookMark } from '../store-slice/blog-slice';
import SEOManager from '../hooks/SEOManager';

import { CLIENT_URL } from '../config';

import useDragScroll from '../hooks/useDragScroll';

const HeroUploadSection = lazy(()=> import('../components/home/HeroUploadSection')) 
const WhyChooseUsSection = lazy(()=> import('../components/home/WhyChooseUsSection')) 
const HowItWorksSection = lazy(()=> import('../components/home/HowItWorksSection')) 
const BlogSection = lazy(()=> import('../components/home/BlogSection')) 
const DemoVideosSectionWrapper = lazy(()=> import('../components/home/DemoVideosSectionWrapper')) 
const StatisticsSection = lazy(()=> import('../components/home/StatisticsSection')) 
const TestimonialsSection = lazy(()=> import('../components/home/TestimonialsSection')) 
const NewsletterSection = lazy(()=> import('../components/home/NewsletterSection')) 
const CTASection = lazy(()=> import('../components/home/CTASection')) 





export const HomePage = () => {
	const dispatch = useDispatch();
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const { HomePageContent, featuredBlogs } = useData();
	const { subscribeToNewsletter } = useSettings();

	const [HeroContent, setHeroContent] = useState({});
	const [mounted, setMounted] = useState(false);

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
    return (
      <main className="relative isolate bg-gray-50 dark:bg-gray-900 w-full min-h-screen">
        <SEOManager
			pageType='website'
			canonical={`${CLIENT_URL}/`} 
		/>
		<HeroUploadSection
			mounted={mounted}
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

			<div className="h-screen w-full" aria-hidden="true" />

			<div className="relative z-10">
				<WhyChooseUsSection whyChooseUs={whyChooseUs} />
				<HowItWorksSection howItWorks={howItWorks} />
				<BlogSection featuredBlogs={featuredBlogs} toggleBookmark={toggleBookmark} navigate={navigate} />
				<DemoVideosSectionWrapper howDemoVideos={howDemoVideos} scrollRef={scrollRef} />
				<StatisticsSection statistics={statistics} />
				<TestimonialsSection testimonials={testimonials} />
				<NewsletterSection subscribeToNewsletter={subscribeToNewsletter} />
				<CTASection HeroContent={HeroContent} />
			</div>
        </main>
    );
};

