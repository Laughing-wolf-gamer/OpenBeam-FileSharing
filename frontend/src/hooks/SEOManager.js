import { useEffect } from "react";
import { useSettings } from "../contexts/SettingContext";
import { inProduction } from "../config";
import logger from "../utils/logger.utils";
import { isBrowser } from "../utils/browser";
function generateStructuredData({
	pageType,
	title,
	description,
	image,
	url,
	Setting
}) {
	const seo = Setting?.seo || {};
	const branding = Setting?.branding || {};

	const socialLinks = [
		seo.facebook,
		seo.twitter,
		seo.instagram,
		seo.linkedin,
		seo.github,
		seo.reddit
	].filter(Boolean);

	const siteUrl = branding?.canonicalUrl || window.location.origin;

	const graph = [];
	graph.push({
		"@type": "Organization",
		name: seo.siteTitle,
		url: siteUrl,
		logo: seo.metaImage,
		description: seo.siteDescription,
		sameAs: socialLinks
	});
	graph.push({
		"@type": "WebSite",
		name: seo.siteTitle,
		url: siteUrl,
		description: seo.siteDescription,
		potentialAction: {
			"@type": "SearchAction",
			target:
				`${siteUrl}/search?q={search_term_string}`,
			"query-input":
				"required name=search_term_string"
		}
	});
	if (pageType === "download") {
		graph.push({
			"@type": "DigitalDocument",
			name: title,
			description,
			contentUrl: url,
			encodingFormat:
				"application/octet-stream",
			datePublished:
				new Date().toISOString()
		});
	}

	if (pageType === "article") {
		graph.push({
			"@type": "Article",
			headline: title,
			description,
			image,
			datePublished:
				new Date().toISOString(),
			author: {
				"@type": "Organization",
				name: seo.siteTitle
			}
		});
	}

	if (pageType === "product") {
		graph.push({
			"@type": "SoftwareApplication",
			name: title,
			description,
			image,
			applicationCategory:
				"WebApplication"
		});
	}

	return {
		"@context": "https://schema.org",
		"@graph": graph
	};
}
export default function SEOManager({
	title,
	pageType ="website",
	description,
	keywords,
	image,
	canonical,
}) {
	const { Setting } = useSettings();

	useEffect(() => {
		if(!isBrowser) return;
		if(!inProduction){
			logger.log("SEOManager is not in production mode");
			return;
		}
		if (!Setting?.branding && !Setting?.seo) return;

		const { lang, canonicalUrl, primaryColor, secondaryColor, darkPrimaryColor, darkSecondaryColor } = Setting.branding;
		const {
			ogType = 'website',
			siteTitle,
			siteDescription,
			siteKeywords,
			metaImage, 
			googleAnalyticsId, 
			metaPixelId, 
			metaTitle,
			metaDescription,
			metaKeywords,
			structuredData,
		} = Setting.seo || {};

		// -------- Title --------
		const finalTitle = title || siteTitle;
		if (finalTitle) document.title = finalTitle;

		// -------- Description --------
		const finalDescription = description || siteDescription;
		if (finalDescription) updateMetaTag("description", finalDescription);

		// -------- Keywords --------
		const finalKeywords = keywords || siteKeywords;
		if (Array.isArray(finalKeywords)){
			updateMetaTag("keywords", finalKeywords.join(", "));
		}else if(typeof finalKeywords === 'string'){
			updateMetaTag("keywords", finalKeywords);
		}

		// -------- Language --------
		if (lang) document.documentElement.lang = lang;

		// -------- Canonical URL --------
		const finalCanonical = canonical || canonicalUrl;
		if (finalCanonical) {
			const url = new URL(finalCanonical, window.location.origin).toString();
			let linkTag = document.querySelector("link[rel='canonical']");
			if (!linkTag) {
				linkTag = document.createElement("link");
				linkTag.rel = "canonical";
				document.head.appendChild(linkTag);
			}
			linkTag.href = url;
		}

		// -------- Structured Data --------
		/* if (structuredData) {
			let script = document.querySelector("#structured-data");
			if (!script) {
				script = document.createElement("script");
				script.type = "application/ld+json";
				script.id = "structured-data";
				document.head.appendChild(script);
			}
			script.innerHTML = JSON.stringify(structuredData);
		} */
		generateStructuredData({
			pageType,
			title: metaTitle || finalTitle,
			description: metaDescription || finalDescription,
			image: metaImage,
			url: finalCanonical,
			Setting
		})
		if(metaTitle || metaDescription || metaKeywords){
			updateMetaTag("title", metaTitle || finalTitle || '');
			updateMetaTag("description", metaDescription || finalDescription || '');
			if(metaKeywords) updateMetaTag("keywords", Array.isArray(metaKeywords) ? metaKeywords.join(", ") : metaKeywords);
		}

		// -------- Brand Colors (CSS Variables) --------
		if(primaryColor || secondaryColor || darkPrimaryColor || darkSecondaryColor){
			const root = document.documentElement;
			if(primaryColor) root.style.setProperty('--brand-primary', primaryColor);
			if(secondaryColor) root.style.setProperty('--brand-secondary', secondaryColor);
			if(darkPrimaryColor) root.style.setProperty('--brand-primary-dark', darkPrimaryColor);
			if(darkSecondaryColor) root.style.setProperty('--brand-secondary-dark', darkSecondaryColor);
			if(primaryColor) root.style.setProperty('--color-primary', primaryColor);
			if(secondaryColor) root.style.setProperty('--color-secondary', secondaryColor);
		}

		// -------- Theme Color Meta --------
		if (primaryColor || darkPrimaryColor) {
			setThemeColorMeta('(prefers-color-scheme: light)', primaryColor || '#4f46e5');
			setThemeColorMeta('(prefers-color-scheme: dark)', darkPrimaryColor || primaryColor || '#1f2937');
		}
		// -------- Open Graph --------
		const finalImage = image || metaImage;
		if (finalTitle) updateMetaProperty("og:title", finalTitle);
		if (finalDescription) updateMetaProperty("og:description", finalDescription);
		if (finalImage) updateMetaProperty("og:image", finalImage);
		if (ogType) updateMetaProperty("og:type", ogType ?? pageType);

		// -------- Twitter Card --------
		if (finalTitle) updateMetaProperty("twitter:title", finalTitle);
		if (finalDescription) updateMetaProperty("twitter:description", finalDescription);
		if (finalImage) updateMetaProperty("twitter:image", finalImage);
		updateMetaProperty("twitter:card", "summary_large_image");

		// -------- Google Analytics --------
		if (googleAnalyticsId && !document.querySelector("#ga-script")) {
			const script1 = document.createElement("script");
			script1.src = `https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`;
			script1.async = true;
			script1.id = "ga-script";
			document.head.appendChild(script1);

			const script2 = document.createElement("script");
			script2.id = "ga-config";
			script2.innerHTML = `
				window.dataLayer = window.dataLayer || [];
				function gtag(){dataLayer.push(arguments);}
				gtag('js', new Date());
				gtag('config', '${googleAnalyticsId}');
			`;
			document.head.appendChild(script2);
		}

		// -------- Meta Pixel (Facebook) --------
		if (metaPixelId && !document.querySelector("#fb-pixel")) {
			const script = document.createElement("script");
			script.id = "fb-pixel";
			script.innerHTML = `
				!function(f,b,e,v,n,t,s)
				{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
				n.callMethod.apply(n,arguments):n.queue.push(arguments)};
				if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
				n.queue=[];t=b.createElement(e);t.async=!0;
				t.src=v;s=b.getElementsByTagName(e)[0];
				s.parentNode.insertBefore(t,s)}(window, document,'script',
				'https://connect.facebook.net/en_US/fbevents.js');
				fbq('init', '${metaPixelId}');
				fbq('track', 'PageView');
			`;
			document.head.appendChild(script);

			const noScript = document.createElement("noscript");
			noScript.innerHTML = `
				<img height="1" width="1" style="display:none"
				src="https://www.facebook.com/tr?id=${metaPixelId}&ev=PageView&noscript=1"/>
			`;
			document.body.appendChild(noScript);
		}

	}, [Setting, title, description, keywords, image, canonical]);

	// -------- Helpers --------
	function updateMetaTag(name, content) {
		let tag = document.querySelector(`meta[name='${name}']`);
		if (!tag) {
			tag = document.createElement("meta");
			tag.name = name;
			document.head.appendChild(tag);
		}
		tag.content = content;
	}

	function updateMetaProperty(property, content) {
		let tag = document.querySelector(`meta[property='${property}']`);
		if (!tag) {
			tag = document.createElement("meta");
			tag.setAttribute("property", property);
			document.head.appendChild(tag);
		}
		tag.content = content;
	}

	function setThemeColorMeta(media, color){
		let tag = document.querySelector(`meta[name='theme-color'][media='${media}']`);
		if(!tag){
			tag = document.createElement('meta');
			tag.name = 'theme-color';
			if(media) tag.setAttribute('media', media);
			document.head.appendChild(tag);
		}
		tag.setAttribute('content', color);
	}
}
