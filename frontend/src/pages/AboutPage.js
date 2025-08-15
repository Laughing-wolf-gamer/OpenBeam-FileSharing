import React from 'react';
import { Linkedin, Mail } from "lucide-react";
import { useData } from '../contexts/DataContext';

const AboutPage = () => {
	const { aboutMeta, aboutSections, teamMembers } = useData();

	// Derive hero content from aboutMeta
	const heroTitle = aboutMeta?.title || 'About Us';
	const heroSubtitle = aboutMeta?.keywords || '';
	const heroDescription = aboutMeta?.description || '';
	const heroLastUpdated = aboutMeta?.lastUpdated ? new Date(aboutMeta.lastUpdated).toLocaleDateString() : '';

	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<div className="min-h-screen bg-white text-gray-800">
				{/* Hero Section */}
				<section className="w-full py-24 text-center bg-gray-900 dark:bg-white text-white dark:text-gray-900">
					<h1 className="text-4xl font-bold mb-4">{heroTitle}</h1>
					{heroSubtitle && <h2 className="text-2xl font-medium mb-4">{heroSubtitle}</h2>}
					{heroDescription && <p className="max-w-2xl mx-auto text-lg">{heroDescription}</p>}
					{heroLastUpdated && (
						<p className="mt-6 text-sm text-gray-400">
							Last updated on: <span className="italic">{heroLastUpdated}</span>
						</p>
					)}
				</section>

				{/* About Sections */}
				<section className="py-16 px-4 md:px-16 bg-white dark:bg-gray-50">
					<div className="max-w-4xl mx-auto space-y-10">
						{(aboutSections||[]).filter(s=> s.visible !== false).map((section, i) => (
							<div key={section._id || i}>
								<h3 className="text-2xl font-semibold mb-2">{section.title}</h3>
								<p className="text-gray-600 whitespace-pre-line">{section.content}</p>
							</div>
						))}
					</div>
				</section>

				{/* Team Members */}
				{(teamMembers||[]).length > 0 && (
					<section className="py-16 dark:bg-gray-50 bg-white px-4 md:px-16">
						<h2 className="text-3xl font-bold text-center mb-12">Meet the Team</h2>
						<div className="grid grid-cols-1 md:grid-cols-3 gap-10 max-w-6xl mx-auto">
							{teamMembers.filter(m=> m.visible !== false).map((member, i) => (
								<div key={member._id || i} className="bg-white rounded-xl shadow-md p-6 text-center">
									{member.image && (
										<img
											src={member.image}
											alt={member.name}
											className="w-24 h-24 mx-auto rounded-full object-cover mb-4"
										/>
									)}
									<h4 className="text-xl font-semibold">{member.name}</h4>
									<p className="text-sm text-indigo-500">{member.role}</p>
									<p className="text-sm text-gray-500 mt-2 whitespace-pre-line">{member.bio}</p>
									<div className="flex justify-center gap-4 mt-4">
										{member.linkedin && (
											<a href={member.linkedin} target="_blank" rel="noreferrer" className="text-gray-600 hover:text-indigo-500 flex items-center gap-1 text-sm">
												<Linkedin className="w-4 h-4" /> LinkedIn
											</a>
										)}
										{member.email && (
											<a href={`mailto:${member.email}`} className="text-gray-600 hover:text-indigo-500 flex items-center gap-1 text-sm">
												<Mail className="w-4 h-4" /> Email
											</a>
										)}
									</div>
								</div>
							))}
						</div>
					</section>
				)}
			</div>
		</div>
	);
}
export default AboutPage;
