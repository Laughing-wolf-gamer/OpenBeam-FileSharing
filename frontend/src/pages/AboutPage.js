import React, { memo, Suspense, useMemo } from 'react';
import { Linkedin, Mail } from "lucide-react";
import { useData } from '../contexts/DataContext';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import { openSocial } from '../config';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';

const TeamMemberCard = memo(({ member,onSocialMediaClick }) => (
	<article className="bg-white rounded-xl shadow-md p-6 text-center">
		{member.image && (
			<picture>
				<source srcSet={`${member.image}?format=webp`} type="image/webp" />
				<LazyLoadImage
					src={member.image}
					alt={member.name}
					className="w-24 h-24 mx-auto rounded-full object-cover mb-4"
					width="96"
					height="96"
					effect='blur'
				/>
			</picture>
		)}
		<h4 className="text-xl font-semibold">{member.name}</h4>
		<p className="text-sm text-indigo-500">{member.role}</p>
		<p className="text-sm text-gray-500 mt-2 whitespace-pre-line">{member.bio}</p>
		<div className="flex justify-center gap-4 mt-4">
			{member.linkedin && (
				<button onClick={() => onSocialMediaClick('linkedin', member.linkedin)} className="text-gray-600 hover:text-indigo-500 flex items-center gap-1 text-sm">
					<Linkedin className="w-4 h-4" /> LinkedIn
				</button>
			)}
			{member.email && (
				<button onClick={() => onSocialMediaClick('email', member.email)} className="text-gray-600 hover:text-indigo-500 flex items-center gap-1 text-sm">
					<Mail className="w-4 h-4" /> Email
				</button>
			)}
		</div>
	</article>
))
TeamMemberCard.displayName = "TeamMemberCard";

const AboutPage = () => {
    const {isLoading, aboutMeta, aboutSections, teamMembers } = useData();
    
    const visibleSections = useMemo(() => (aboutSections || []).filter(s => s.visible !== false), [aboutSections]);
    const visibleMembers = useMemo(() => (teamMembers || []).filter(m => m.visible !== false), [teamMembers]);

    const heroTitle = aboutMeta?.title || 'About Us';
    const heroSubtitle = aboutMeta?.keywords || '';
    const heroDescription = aboutMeta?.description || '';
    const heroLastUpdated = aboutMeta?.lastUpdated ? new Date(aboutMeta.lastUpdated).toLocaleDateString() : '';
	if (isLoading) {
		return <LoadingSpinner/>
	}
    return (
        <div className="bg-gray-50 dark:bg-gray-900">
            <div className="min-h-screen bg-white text-gray-800">
                
                {/* Hero Section */}
                <header className="w-full py-16 sm:py-20 md:py-24 text-center bg-gray-900 dark:bg-white text-white dark:text-gray-900">
                    <h1 className="text-3xl sm:text-4xl font-bold mb-4">{heroTitle}</h1>
                    {heroSubtitle && <h2 className="text-xl sm:text-2xl font-medium mb-4">{heroSubtitle}</h2>}
                    {heroDescription && <h4 className="max-w-2xl mx-auto text-base sm:text-xl">{heroDescription}</h4>}
                    {heroLastUpdated && (
                        <p className="mt-6 text-xs sm:text-sm text-gray-400">
                            Last updated on: <time className="italic">{new Date(heroLastUpdated).toLocaleDateString()}</time>
                        </p>
                    )}
                </header>

                {/* About Sections */}
                {visibleSections.length > 0 && (
                    <section className="py-8 sm:py-12 px-4 sm:px-8 md:px-16 bg-white dark:bg-gray-50">
                        <div className="max-w-4xl mx-auto space-y-8 sm:space-y-10">
                            {visibleSections.map((section, i) => (
                                <article key={section._id || i}>
                                    <h3 className="text-lg sm:text-2xl font-semibold mb-2">{section.title}</h3>
                                    <p className="text-gray-600 whitespace-pre-line text-sm sm:text-base">{section.content}</p>
                                </article>
                            ))}
                        </div>
                    </section>
                )}

                {/* Team Members */}
                {visibleMembers.length > 0 && (
                    <section className="py-8 sm:py-12 bg-white dark:bg-gray-50 px-4 sm:px-8 md:px-16">
                        <h2 className="text-2xl sm:text-3xl font-bold text-center mb-8 sm:mb-12">Meet the Team</h2>
                        <Suspense fallback={<p className="text-center">Loading team...</p>}>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 sm:gap-10 max-w-6xl mx-auto">
                                {visibleMembers.map((member, i) => (
                                    <TeamMemberCard key={member._id || i} member={member} onSocialMediaClick = {(platform,link)=> openSocial(platform,link)} />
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
