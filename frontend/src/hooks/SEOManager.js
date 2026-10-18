import { ServerSEO, getServerSEO } from './ServerSEO';
import React from "react";
import { Helmet } from "react-helmet-async";
import { inProduction } from "../config";
import logger from "../utils/logger.utils";
import { useData } from "../contexts/DataContext";

function generateStructuredData({
	pageType,
	title,
	description,
	image,
	url,
	Setting,
}) {
	const seo = Setting?.seo || {};
	const branding = Setting?.branding || {};

	const socialLinks = [
		seo.facebook,
		seo.twitter,
		seo.instagram,
		seo.linkedin,
		seo.github,
		seo.reddit,
	].filter(Boolean);

	const siteUrl = branding?.canonicalUrl || "https://openbeam.cloud";

	const graph = [];

	graph.push({
		"@type": "Organization",
		name: seo.siteTitle,
		url: siteUrl,
		logo: seo.metaImage,
		description: seo.siteDescription,
		sameAs: socialLinks,
	});

	graph.push({
		"@type": "WebSite",
		name: seo.siteTitle,
		url: siteUrl,
		description: seo.siteDescription,

	});

	if (pageType === "download") {
		graph.push({
		"@type": "DigitalDocument",
		name: title,
		description,
		contentUrl: url,
		encodingFormat: "application/octet-stream",
		});
	}

	if (pageType === "article") {
		graph.push({
		"@type": "Article",
		headline: title,
		description,
		image,
		author: {
			"@type": "Organization",
			name: seo.siteTitle,
		},
		mainEntityOfPage: {
			"@type": "WebPage",
			"@id": url,
		},
		});
	}

	if (pageType === "product") {
		graph.push({
		"@type": "SoftwareApplication",
		name: title,
		description,
		image,
		applicationCategory: "WebApplication",
		});
	}

	return {
		"@context": "https://schema.org",
		"@graph": graph,
	};
}

export default function SEOManager({
	title,
	pageType = "website",
	description,
	keywords,
	image,
	canonical,
}) {
	const { Setting, legalSetting } = useData();
	const serverSEO = getServerSEO();
	if (serverSEO) return <ServerSEO value={serverSEO} />;

	if (!inProduction) {
		return null;
	}

	const branding = Setting?.branding || {};
	const seo = Setting?.seo || {};

	const baseUrl =
		branding?.canonicalUrl ||
		"https://openbeam.cloud";

	const pathname =
		typeof window !== "undefined"
		? window.location.pathname
		: "";

    const pageKeys = { '/upload': 'UploadPageSeo', '/folder-upload': 'FolderUploadPageSeo', '/blog': 'BlogPageSeo', '/about': 'AboutPageSeo' };
    const metaKeys = { '/about': 'aboutMeta', '/faq': 'faqsMeta', '/contact': 'contactFormMeta', '/terms-of-service': 'termsMeta', '/privacy-policy': 'privacyPolicyMeta' };
    const local = legalSetting?.seoSettings?.[pageKeys[pathname]] || legalSetting?.[metaKeys[pathname]] || {};
    if (pathname === '/') {
        title = seo.metaTitle || seo.siteTitle || title;
        description = seo.metaDescription || seo.siteDescription || description;
    }
    title = local.title || title;
    description = local.description || description;
    canonical = local.canonical || local.cannonical || canonical;
    image = local.image || image;
	let finalCanonical = canonical
		? canonical
		: `${baseUrl}${pathname}`;

	try {
        const url = new URL(finalCanonical, baseUrl);
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid canonical');
        url.search = ''; url.hash = '';
        url.pathname = url.pathname.replace(/\/+$/, '') || '/';
        finalCanonical = url.href;
    } catch { finalCanonical = new URL(pathname, 'https://openbeam.cloud').href; }

	const finalTitle =
		title ||
		seo.metaTitle ||
		seo.siteTitle;

	const finalDescription =
		description ||
		seo.metaDescription ||
		seo.siteDescription;

	let finalKeywords =
		keywords ||
		seo.metaKeywords ||
		seo.siteKeywords;
		logger.info("SEOManager - Final Keywords:", finalKeywords);

	if (Array.isArray(finalKeywords)) {
		finalKeywords = finalKeywords.join(", ");
	}

	const finalImage =
		image ??
		seo.metaImage ?? `${baseUrl}/og-image.png`;

	const ogType =
		seo.ogType ||
		pageType ||
		"website";

	const structuredData = generateStructuredData({
		pageType,
		title: finalTitle,
		description: finalDescription,
		image: finalImage,
		url: finalCanonical,
		Setting,
	});

	return (
		<Helmet>
        {local.robots && <meta name="robots" content={local.robots} />}
		{/* Title */}
		{finalTitle && (
			<title>{finalTitle}</title>
		)}

		{/* Description */}
		{finalDescription && (
			<meta
			name="description"
			content={finalDescription}
			/>
		)}

		{/* Keywords */}
		{finalKeywords && (
			<meta
			name="keywords"
			content={finalKeywords}
			/>
		)}

		{/* Canonical */}
		{finalCanonical && (
			<link
			rel="canonical"
			href={finalCanonical}
			/>
		)}

		{/* Language */}
		{branding.lang && (
			<html lang={branding.lang} />
		)}

		{/* Theme Colors */}
		{branding.primaryColor && (
			<meta
			name="theme-color"
			media="(prefers-color-scheme: light)"
			content={branding.primaryColor}
			/>
		)}

		{(branding.darkPrimaryColor ||
			branding.primaryColor) && (
			<meta
			name="theme-color"
			media="(prefers-color-scheme: dark)"
			content={
				branding.darkPrimaryColor ||
				branding.primaryColor
			}
			/>
		)}

		{/* Open Graph */}
		{finalTitle && (
			<meta
			property="og:title"
			content={finalTitle}
			/>
		)}

		{finalDescription && (
			<meta
			property="og:description"
			content={finalDescription}
			/>
		)}

		{finalImage && (
			<meta
			property="og:image"
			content={finalImage}
			/>
		)}

		{finalCanonical && (
			<meta
			property="og:url"
			content={finalCanonical}
			/>
		)}

		{ogType && (
			<meta
			property="og:type"
			content={ogType}
			/>
		)}

		{/* Twitter */}
		<meta
			name="twitter:card"
			content="summary_large_image"
		/>

		{finalTitle && (
			<meta
			name="twitter:title"
			content={finalTitle}
			/>
		)}

		{finalDescription && (
			<meta
			name="twitter:description"
			content={finalDescription}
			/>
		)}

		{finalImage && (
			<meta
			name="twitter:image"
			content={finalImage}
			/>
		)}

		{/* Structured Data */}
		<script type="application/ld+json">
			{JSON.stringify(structuredData)}
		</script>

		{/* Google Analytics */}
		{seo.googleAnalyticsId && (
			<>
			<script
				async
				src={`https://www.googletagmanager.com/gtag/js?id=${seo.googleAnalyticsId}`}
			/>

			<script>
				{`
				window.dataLayer = window.dataLayer || [];
				function gtag(){dataLayer.push(arguments);} 
				gtag('js', new Date());
				gtag('config', '${seo.googleAnalyticsId}', {
                        send_page_view: false,
                        page_location: window.location.origin + '/',
                        page_referrer: '',
                        page_title: 'OpenBeam'
                    });
				`}
			</script>
			</>
		)}

		{/* Meta Pixel */}
		{seo.metaPixelId && (
			<script>
			{`
				!function(f,b,e,v,n,t,s)
				{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
				n.callMethod.apply(n,arguments):n.queue.push(arguments)};
				if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
				n.queue=[];t=b.createElement(e);t.async=!0;
				t.src=v;s=b.getElementsByTagName(e)[0];
				s.parentNode.insertBefore(t,s)}(window, document,'script',
				'https://connect.facebook.net/en_US/fbevents.js');
				fbq('init', '${seo.metaPixelId}');
				fbq('track', 'PageView');
			`}
			</script>
		)}
		</Helmet>
	);
}