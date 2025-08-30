import React, { memo, Suspense, useMemo } from 'react';
import { Linkedin, Mail } from "lucide-react";
import { useData } from '../contexts/DataContext';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import { CLIENT_URL, openSocial } from '../config';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import SEOManager from '../hooks/SEOManager';

const TeamMemberCard = memo(({ member, onSocialMediaClick }) => (
	<article className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 text-center transition-colors">
		{member.image && (
			<picture>
				<source srcSet={`${member.image}?format=webp`} type="image/webp" />
				<LazyLoadImage
					src={member.image}
					alt={member.name}
					className="w-24 h-24 mx-auto rounded-full object-cover mb-4 border border-gray-200 dark:border-gray-600"
					width="96"
					height="96"
					effect="blur"
				/>
			</picture>
		)}
		<h4 className="text-xl font-semibold text-gray-900 dark:text-white">{member.name}</h4>
		<p className="text-sm text-indigo-500 dark:text-indigo-400">{member.role}</p>
		<p className="text-sm text-gray-600 dark:text-gray-300 mt-2 whitespace-pre-line">{member.bio}</p>
		<div className="flex justify-center gap-4 mt-4">
			{member.linkedin && (
				<button
					onClick={() => onSocialMediaClick('linkedin', member.linkedin)}
					className="text-gray-600 dark:text-gray-300 hover:text-indigo-500 dark:hover:text-indigo-400 flex items-center gap-1 text-sm"
				>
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
			)}
			{member.email && (
				<button
					onClick={() => onSocialMediaClick('email', member.email)}
					className="text-gray-600 dark:text-gray-300 hover:text-indigo-500 dark:hover:text-indigo-400 flex items-center gap-1 text-sm"
				>
					<Mail className="w-4 h-4" /> Email
				</button>
			)}
		</div>
	</article>
));
TeamMemberCard.displayName = "TeamMemberCard";

const AboutPage = () => {
	const {
		isLoading,
		aboutMeta,
		aboutSections,
		teamMembers,
		seoSettings
	} = useData();
	const visibleSections = useMemo(() => (aboutSections || []).filter(s => s.visible !== false), [aboutSections]);
	const visibleMembers = useMemo(() => (teamMembers || []).filter(m => m.visible !== false), [teamMembers]);

	const heroTitle = aboutMeta?.title || 'About Us';
	const heroSubtitle = aboutMeta?.keywords || '';
	const heroDescription = aboutMeta?.description || '';
	const heroLastUpdated = aboutMeta?.lastUpdated ? new Date(aboutMeta.lastUpdated).toLocaleDateString() : '';

	if (isLoading) {
		return <LoadingSpinner />;
	}

	return (
		<div className="bg-gray-50 dark:bg-gray-900 min-h-screen transition-colors">
			<SEOManager
				title={seoSettings?.AboutPageSeo?.title || heroTitle}
				description={seoSettings?.AboutPageSeo?.description || heroDescription}
				keywords={seoSettings?.AboutPageSeo?.keywords || heroSubtitle}
				canonical={
					seoSettings?.AboutPageSeo?.canonical ||
					`${CLIENT_URL}/about`
				}
			/>
			<div className="bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200">
				{/* Hero Section */}
				<header className="w-full py-16 sm:py-20 md:py-24 text-center bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 transition-colors">
				<h1 className="text-3xl sm:text-4xl font-bold mb-4">{heroTitle}</h1>
				{heroDescription && <h4 className="max-w-2xl mx-auto text-base sm:text-xl">{heroDescription}</h4>}
				{heroLastUpdated && (
					<p className="mt-6 text-xs sm:text-sm text-gray-300 dark:text-gray-600">
						Last updated on: <time className="italic">{heroLastUpdated}</time>
					</p>
				)}
				</header>

				{/* About Sections */}
				{visibleSections.length > 0 && (
				<section className="py-8 sm:py-12 px-4 sm:px-8 md:px-16 bg-white dark:bg-gray-800 transition-colors">
					<div className="max-w-4xl mx-auto space-y-8 sm:space-y-10">
					{visibleSections.map((section, i) => (
						<article key={section._id || i}>
						<h3 className="text-lg sm:text-2xl font-semibold mb-2 text-gray-900 dark:text-white">
							{section.title}
						</h3>
						<p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 whitespace-pre-line">
							{section.content}
						</p>
						</article>
					))}
					</div>
				</section>
				)}

				{/* Team Members */}
				{visibleMembers.length > 0 && (
				<section className="py-8 sm:py-12 bg-gray-50 dark:bg-gray-900 px-4 sm:px-8 md:px-16 transition-colors">
					<h2 className="text-2xl sm:text-3xl font-bold text-center mb-8 sm:mb-12 text-gray-900 dark:text-white">
					Meet the Team
					</h2>
					<Suspense fallback={<p className="text-center">Loading team...</p>}>
					<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 sm:gap-10 max-w-6xl mx-auto">
						{visibleMembers.map((member, i) => (
						<TeamMemberCard
							key={member._id || i}
							member={member}
							onSocialMediaClick={(platform, link) => openSocial(platform, link)}
						/>
						))}
					</div>
					</Suspense>
				</section>
				)}
			</div>
		</div>
	);
};

export default AboutPage;
