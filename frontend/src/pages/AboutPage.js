import React, { memo, Suspense, useMemo } from 'react';
import * as LucidIcons from 'lucide-react';
import { useData } from '../contexts/DataContext';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import { CLIENT_URL, openSocial } from '../config';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import SEOManager from '../hooks/SEOManager';

const pickIcon = (name) => {
    if (!name) return LucidIcons.Sparkles;
    return LucidIcons[name] || LucidIcons.Sparkles;
};

const StatBadge = ({ label, value }) => (
    <div className="rounded-xl border bg-white dark:bg-gray-800/60 px-5 py-4 shadow-sm text-center">
        <div className="text-2xl font-bold text-gray-900 dark:text-white">{value}</div>
        <div className="mt-1 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</div>
    </div>
);

const ValueCard = ({ title, description, icon }) => {
    const Icon = pickIcon(icon);
    return (
        <div className="group rounded-2xl border bg-white/80 dark:bg-gray-800/70 p-5 shadow-sm hover:shadow-md transition-all">
            <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-300 flex items-center justify-center mb-3">
                <Icon className="w-5 h-5" />
            </div>
            <h4 className="font-semibold text-gray-900 dark:text-white">{title}</h4>
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{description}</p>
        </div>
    );
};

const TeamMemberCard = memo(({ member, onSocialMediaClick }) => (
    <article className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm hover:shadow-md transition-all border p-6 text-center">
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
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white">{member.name}</h4>
        <p className="text-sm text-indigo-600 dark:text-indigo-400">{member.role}</p>
        {member.bio && <p className="text-sm text-gray-600 dark:text-gray-300 mt-2 whitespace-pre-line">{member.bio}</p>}
        <div className="flex justify-center gap-4 mt-4">
            {member.linkedin && (
                <button
                    onClick={() => onSocialMediaClick('linkedin', member.linkedin)}
                    className="text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 text-sm"
                >
                    <LucidIcons.Linkedin className="w-4 h-4" /> LinkedIn
                </button>
            )}
            {member.email && (
                <button
                    onClick={() => onSocialMediaClick('email', member.email)}
                    className="text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 text-sm"
                >
                    <LucidIcons.Mail className="w-4 h-4" /> Email
                </button>
            )}
        </div>
    </article>
));
TeamMemberCard.displayName = 'TeamMemberCard';

export const AboutPage = () => {
    const {
        isLoading,
		legalSetting,
        // aboutMeta,
        // aboutSections,
        // teamMembers,
        seoSettings
    } = useData();
	const {
		aboutMeta,
		aboutSections,
		teamMembers,
	} = useMemo(() => {
		if(legalSetting){
			return {
				aboutMeta:legalSetting.aboutMeta || {},
				aboutSections:legalSetting.aboutSections || [],
				teamMembers:legalSetting.teamMembers || []
			}
		}
	},[legalSetting])
    const visibleSections = useMemo(
        () => (aboutSections || []).filter((s) => s?.visible !== false),
        [aboutSections]
    );
    const visibleMembers = useMemo(
        () => (teamMembers || []).filter((m) => m?.visible !== false),
        [teamMembers]
    );

    const heroTitle = aboutMeta?.title || 'About Openbeam';
    const heroSubtitle = aboutMeta?.keywords || '';
    const heroDescription = aboutMeta?.description || '';
    const heroLastUpdated = aboutMeta?.lastUpdated ? new Date(aboutMeta.lastUpdated).toLocaleDateString() : '';
    const heroImage = aboutMeta?.coverImage || aboutMeta?.banner || '';

    // Optional stats/values if present in meta
    const stats = Array.isArray(aboutMeta?.stats) ? aboutMeta.stats : [];
    const values = Array.isArray(aboutMeta?.values) ? aboutMeta.values : [];

    if (isLoading) return <LoadingSpinner />;

    return (
        <div className="bg-gray-50 dark:bg-gray-900 min-h-screen transition-colors">
            <SEOManager
                title={seoSettings?.AboutPageSeo?.title || heroTitle}
                description={seoSettings?.AboutPageSeo?.description || heroDescription}
                keywords={seoSettings?.AboutPageSeo?.keywords || heroSubtitle}
                canonical={seoSettings?.AboutPageSeo?.canonical || `${CLIENT_URL}/about`}
            />

            {/* Hero */}
            <header className="relative overflow-hidden">
                <div
                    className="absolute inset-0 -z-10"
                    aria-hidden="true"
                    style={{
                        backgroundImage: heroImage
                            ? `linear-gradient(to bottom, rgba(17,24,39,0.65), rgba(17,24,39,0.65)), url(${heroImage})`
                            : 'linear-gradient(135deg, #eef2ff, #f5f3ff)',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                    }}
                />
                <div className="max-w-6xl mx-auto px-4 sm:px-8 py-16 sm:py-24">
                    <div className="text-center dark:text-white text-gray-700">
                        <h3 className="text-3xl sm:text-5xl font-extrabold tracking-tight">{heroTitle}</h3>
                        {heroDescription && (
                            <p className="mt-3 text-base sm:text-lg opacity-90">{heroDescription}</p>
                        )}
                        {heroLastUpdated && (
                            <p className="mt-4 text-xs opacity-80">
                                Last updated <time className="italic">{heroLastUpdated}</time>
                            </p>
                        )}
                    </div>

                    {stats.length > 0 && (
                        <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-4">
                            {stats.map((s, i) => (
                                <StatBadge key={i} label={s.label} value={s.value} />
                            ))}
                        </div>
                    )}
                </div>
            </header>

            {/* Story / Sections (alternating) */}
            {visibleSections.length > 0 && (
                <section className="py-12 sm:py-16">
                    <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-10">
                        {visibleSections.map((section, idx) => {
                            const Icon = pickIcon(section.icon);
                            const isReversed = idx % 2 === 1;
                            return (
                                <article
                                    key={section._id || idx}
                                    className={`grid grid-cols-1 md:grid-cols-2 gap-8 items-center`}
                                >
                                    <div className={`${isReversed ? 'md:order-2' : ''}`}>
                                        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 text-xs mb-3">
                                            <Icon className="w-4 h-4" />
                                            {section.title}
                                        </div>
                                        <h3 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                                            {section.heading || section.title}
                                        </h3>
                                        <p className="text-gray-700 dark:text-gray-300 whitespace-pre-line">
                                            {section.content}
                                        </p>
                                    </div>
                                    <div className={`${isReversed ? 'md:order-1' : ''}`}>
                                        {section.backgroundImage ? (
                                            <picture>
                                                <source srcSet={`${section.backgroundImage}?format=webp`} type="image/webp" />
                                                <LazyLoadImage
                                                    src={section.backgroundImage}
                                                    alt={section.title}
                                                    className="w-full h-64 md:h-72 rounded-2xl object-cover border shadow-sm"
                                                    effect="blur"
                                                />
                                            </picture>
                                        ) : (
                                            <div className="h-48 rounded-2xl border-dashed border-2 border-gray-300 dark:border-gray-700 flex items-center justify-center text-gray-400">
                                                No image provided
                                            </div>
                                        )}
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* Values */}
            {values.length > 0 && (
                <section className="py-12 sm:py-16 bg-white dark:bg-gray-800">
                    <div className="max-w-6xl mx-auto px-4 sm:px-8">
                        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white text-center">
                            Our Values
                        </h2>
                        <p className="text-sm text-gray-600 dark:text-gray-300 text-center mt-2">
                            What drives our decisions and helps us serve you better.
                        </p>
                        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {values.map((v, i) => (
                                <ValueCard
                                    key={i}
                                    title={v.title || 'Value'}
                                    description={v.description || ''}
                                    icon={v.icon}
                                />
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Team */}
            {visibleMembers.length > 0 && (
                <section className="py-12 sm:py-16">
                    <div className="max-w-6xl mx-auto px-4 sm:px-8">
                        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white text-center">
                            Meet the Team
                        </h2>
                        <Suspense fallback={<p className="text-center mt-6">Loading team...</p>}>
                            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                                {visibleMembers.map((member, i) => (
                                    <TeamMemberCard
                                        key={member._id || i}
                                        member={member}
                                        onSocialMediaClick={(platform, link) => openSocial(platform, link)}
                                    />
                                ))}
                            </div>
                        </Suspense>
                    </div>
                </section>
            )}

            {/* CTA */}
            <section className="py-12 sm:py-16">
                <div className="max-w-6xl mx-auto px-4 sm:px-8">
                    <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white p-8 sm:p-10 shadow">
                        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, #fff, transparent 35%)' }} />
                        <div className="relative grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
                            <div className="lg:col-span-2">
                                <h3 className="text-2xl font-bold">Want to learn more about our mission?</h3>
                                <p className="mt-2 text-sm opacity-95">
                                    We’re building fast, secure, user-friendly tools for sharing and storing files. Reach out to our team anytime.
                                </p>
                            </div>
                            <div className="lg:col-span-1 flex gap-3 lg:justify-end">
                                <a
                                    href="/contact"
                                    className="inline-flex items-center px-4 py-2 rounded-md bg-white text-indigo-700 hover:bg-gray-100 text-sm font-medium"
                                >
                                    Contact us
                                </a>
                                <a
                                    href="/upload"
                                    className="inline-flex items-center px-4 py-2 rounded-md border border-white/70 text-white hover:bg-white/10 text-sm font-medium"
                                >
                                    Start uploading
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default AboutPage;

