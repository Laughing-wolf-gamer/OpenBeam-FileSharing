import React from 'react';
import { Twitter, Github, Linkedin, Instagram, Dribbble } from "lucide-react";
const aboutPageData = {
	hero: {
		header: "Behind FileTemp",
		subtitle: "We’re building the future of secure, simple file sharing.",
		description:
		"FileTemp is a Gen-Z-focused file sharing platform where design meets functionality. We're passionate about privacy, performance, and putting users first.",
		lastUpdated: "July 25, 2025", // <-- added this line
	},
	aboutSections: [
		{
		title: "Our Mission",
		details:
			"To empower people with lightning-fast, secure, and private file sharing experiences — without complexity or compromise.",
		},
		{
		title: "Our Story",
		details:
			"FileTemp was born from frustration. We needed a quick and fun way to share big files with zero friction — so we built one. From a weekend hack to a global platform, our journey has been all about simplicity, speed, and design.",
		},
		{
		title: "Our Values",
		details:
			"🌐 Privacy by default. 🚀 Speed with purpose. 🎯 Transparency. 🎨 Creative freedom. 💚 Community-driven growth.",
		},
	],
	teamMembers: [
		{
			name: "Ayan Dutta",
			designation: "Founder & Full Stack Engineer",
			workDetails:
				"Built FileTemp from the ground up with a mission to simplify file sharing for Gen-Z users.",
			image:
				"https://images.unsplash.com/photo-1603415526960-f7e0328c63b1?auto=format&fit=crop&w=200&q=80",
			enabled: true,
			socialLinks: {
				twitter: "https://twitter.com/ayandutta",
				github: "https://github.com/ayandutta",
				linkedin: "https://linkedin.com/in/ayandutta",
			},
		},
		{
			name: "Neha Roy",
			designation: "UI/UX Designer",
			workDetails:
				"Crafts funky, neon-inspired interfaces tailored for Gen-Z's visual language.",
			image:
				"https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=200&q=80",
			enabled: true,
			socialLinks: {
				dribbble: "https://dribbble.com/neharoy",
				linkedin: "https://linkedin.com/in/neha-roy",
			},
		},
		{
			name: "Ritik Sharma",
			designation: "Growth & Marketing Lead",
			workDetails:
				"Making FileTemp go viral through organic campaigns and digital storytelling.",
			image:
				"https://images.unsplash.com/photo-1595152772835-219674b2a8a6?auto=format&fit=crop&w=200&q=80",
			enabled: true,
			socialLinks: {
				twitter: "https://twitter.com/ritiksharma",
				instagram: "https://instagram.com/ritik.viral",
			},
		},
	],
};

const AboutPage = () => {
		const Icon = ({ type }) => {
			const iconMap = {
				twitter: <Twitter className="w-5 h-5" />,
				github: <Github className="w-5 h-5" />,
				linkedin: <Linkedin className="w-5 h-5" />,
				instagram: <Instagram className="w-5 h-5" />,
				dribbble: <Dribbble className="w-5 h-5" />,
			};
			return iconMap[type] || null;
		};
		const { hero, aboutSections, teamMembers } = aboutPageData;

	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<div className="min-h-screen bg-white text-gray-800">
				{/* Hero Section */}
				<section className="w-full py-24 text-center bg-gray-900 dark:bg-white text-white dark:text-gray-900">
					<h1 className="text-4xl font-bold mb-4">{hero.header}</h1>
					<h2 className="text-2xl font-medium mb-4">{hero.subtitle}</h2>
					<p className="max-w-2xl mx-auto text-lg">{hero.description}</p>

					{/* Last Updated */}
					<p className="mt-6 text-sm text-gray-400">
						Last updated on: <span className="italic">{hero.lastUpdated}</span>
					</p>
				</section>

				{/* About Sections */}
				<section className="py-16 px-4 md:px-16 bg-white dark:bg-gray-50">
					<div className="max-w-4xl mx-auto space-y-10">
						{aboutSections.map((section, i) => (
							<div key={i}>
								<h3 className="text-2xl font-semibold mb-2">{section.title}</h3>
								<p className="text-gray-600">{section.details}</p>
							</div>
						))}
					</div>
				</section>

				{/* Team Members */}
				<section className="py-16 dark:bg-gray-50 bg-white px-4 md:px-16">
					<h2 className="text-3xl font-bold text-center mb-12">Meet the Team</h2>
					<div className="grid grid-cols-1 md:grid-cols-3 gap-10 max-w-6xl mx-auto">
						{teamMembers.map((member, i) => (
							<div key={i} className="bg-white rounded-xl shadow-md p-6 text-center">
							<img
								src={member.image}
								alt={member.name}
								className="w-24 h-24 mx-auto rounded-full object-cover mb-4"
							/>
							<h4 className="text-xl font-semibold">{member.name}</h4>
							<p className="text-sm text-indigo-500">{member.designation}</p>
							<p className="text-sm text-gray-500 mt-2">{member.workDetails}</p>
								<div className="flex justify-center gap-3 mt-4">
									{Object.entries(member.socialLinks || {}).map(([platform, url]) => (
										<a key={platform} href={url} target="_blank" rel="noreferrer" className="text-gray-600 hover:text-indigo-500">
											<Icon type={platform} />
										</a>
									))}
								</div>
							</div>
						))}
					</div>
				</section>
			</div>
		</div>
	);
}
export default AboutPage;
