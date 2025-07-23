import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Save, Plus, Trash2, Edit3, Eye, Globe, FileText, Shield, HelpCircle, Users, Phone, EyeOff, Contact } from 'lucide-react';
import { fetchLegalSettings, updateLegalSettingContent } from '../store-slice/legal-slice';
import { SortableList } from '../components/helpers/SortableList';

export const WebsitePages = () => {
	const{
		LegalSettings
	} = useSelector(state => state.legalSetting)
	const dispatch = useDispatch();
	const [activeTab, setActiveTab] = useState('privacy-policy');
	const [isEditing, setIsEditing] = useState(null);

	// Privacy Policy Sections
	const [privacyPolicyMeta, setPrivacyPolicyMeta] = useState({
		title: 'Privacy Policy - FileShare',
		description: 'Learn how FileShare protects your privacy and handles your personal data.',
		keywords: 'privacy policy, data protection, file sharing, security',
		lastUpdated: '2025-01-20'
	});

	const [privacyPolicySections, setPrivacyPolicySections] = useState([
		{
		id: '1',
		title: 'Information We Collect',
		content: 'We collect information you provide directly to us when you create an account, upload files, or contact us. This includes your name, email address, and the files you choose to share through our platform.',
		order: 1,
		visible: true,
		subsections: [
			{
				id: 'privacy-1-1',
				title: 'Personal Information',
				content: 'We collect personal information such as your name, email address, and contact details when you create an account or contact us.',
				visible: true,
				order: 1,
				parentSectionId: 'privacy-1'
			},
			{
				id: 'privacy-1-2',
				title: 'Usage Data',
				content: 'We automatically collect information about how you use our service, including file upload patterns, download statistics, and feature usage.',
				visible: true,
				order: 2,
				parentSectionId: 'privacy-1'
			},
			{
				id: 'privacy-1-3',
				title: 'Technical Information',
				content: 'We collect technical data such as IP addresses, browser type, device information, and operating system for security and optimization purposes.',
				visible: true,
				order: 3,
				parentSectionId: 'privacy-1'
			}
		]
		},
		{
		id: '2',
		title: 'How We Use Your Information',
		content: 'We use your information to provide our file sharing services, send notifications about your shared files, improve our platform, and communicate with you about updates or support issues.',
		order: 2,
		visible: true,
		subsections: [
			{
			id: 'privacy-2-1',
			title: 'Service Provision',
			content: 'Your information helps us deliver file sharing services, manage your account, and provide customer support.',
			visible: true,
			order: 1,
			parentSectionId: 'privacy-2'
			}
		]
		},
		{
		id: '3',
		title: 'Information Sharing and Disclosure',
		content: 'We do not sell or rent your personal information to third parties. We may share your information only in specific circumstances: with your consent, to comply with legal obligations, or to protect our rights and users.',
		order: 3,
		visible: true,
		subsections: []
		},
		{
		id: '4',
		title: 'Data Security',
		content: 'We implement industry-standard security measures including encryption, secure servers, and regular security audits to protect your personal information and files from unauthorized access.',
		order: 4,
		visible: true,
		subsections: []
		},
		{
		id: '5',
		title: 'Data Retention',
		content: 'We retain your personal information for as long as your account is active or as needed to provide services. Files are automatically deleted after their expiration date as set by the sender.',
		order: 5,
		visible: true,
		subsections: []
		},
		{
		id: '6',
		title: 'Your Rights and Choices',
		content: 'You have the right to access, update, or delete your personal information. You can also control email notifications and data sharing preferences through your account settings.',
		order: 6,
		visible: true,
		subsections: []
		}
	]);

	// Terms and Conditions Sections
	const [termsMeta, setTermsMeta] = useState({
		title: 'Terms and Conditions - FileShare',
		description: 'Terms of service and conditions for using FileShare platform.',
		keywords: 'terms of service, conditions, file sharing, legal',
		lastUpdated: '2025-01-20'
	});

	const [termsSections, setTermsSections] = useState([
		{
		id: '1',
		title: 'Acceptance of Terms',
		content: 'By accessing and using FileShare, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to these terms, please do not use our service.',
		order: 1,
		visible: true,
		subsections: [
			{
				id: 'terms-1-1',
				title: 'Agreement to Terms',
				content: 'By accessing our website and using our file sharing service, you acknowledge that you have read, understood, and agree to be bound by these Terms and Conditions.',
				visible: true,
				order: 1,
				parentSectionId: 'terms-1'
			},
			{
			id: 'terms-1-2',
			title: 'Modifications to Terms',
			content: 'We reserve the right to modify these terms at any time. Changes will be effective immediately upon posting on our website.',
			visible: true,
			order: 2,
			parentSectionId: 'terms-1'
			}
		]
		},
		{
		id: '2',
		title: 'Description of Service',
		content: 'FileShare is a secure file sharing platform that allows users to upload, share, and manage files with password protection, expiration dates, and download tracking capabilities.',
		order: 2,
		visible: true,
		subsections: [
			{
			id: 'terms-2-1',
			title: 'Permitted Uses',
			content: 'You may use our service to share files for legitimate business and personal purposes, subject to our acceptable use policy.',
			visible: true,
			order: 1,
			parentSectionId: 'terms-2'
			}
		]
		},
		{
		id: '3',
		title: 'User Responsibilities',
		content: 'Users are responsible for the content they upload and share. You must not upload files that contain malware, violate intellectual property rights, or are illegal in nature.',
		order: 3,
		visible: true,
		subsections: []
		},
		{
		id: '4',
		title: 'File Storage and Sharing',
		content: 'Files are stored securely on our servers for the duration specified during upload. Users can set expiration dates, password protection, and access controls for their shared files.',
		order: 4,
		visible: true,
		subsections: []
		},
		{
		id: '5',
		title: 'Prohibited Uses',
		content: 'You may not use our service for any unlawful purpose, to transmit harmful content, or to violate any applicable laws or regulations. We reserve the right to terminate accounts that violate these terms.',
		order: 5,
		visible: true,
		subsections: []
		},
		{
		id: '6',
		title: 'Limitation of Liability',
		content: 'FileShare shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of the service.',
		order: 6,
		visible: true,
		subsections: []
		}
	]);

	console.log("termsSections ",termsSections);

	// FAQs
	const [faqsMeta, setFaqsMeta] = useState({
		title: 'Frequently Asked Questions - FileShare',
		description: 'Find answers to common questions about FileShare file sharing platform.',
		keywords: 'FAQ, help, file sharing, support, questions',
		lastUpdated: '2025-01-20'
	});

	const [faqs, setFaqs] = useState([
		{
		id: '1',
		question: 'How large can my files be?',
		answer: 'You can upload files up to 5GB in size. For larger files, please contact our support team for enterprise solutions.',
		category: 'File Sharing',
		order: 1,
		visible: true
		},
		{
		id: '2',
		question: 'How long do shared files remain available?',
		answer: 'Files remain available until their expiration date, which you can set when sharing. The default is 7 days, but you can choose anywhere from 1 hour to 30 days.',
		category: 'File Sharing',
		order: 2,
		visible: true
		},
		{
		id: '3',
		question: 'Can I password protect my files?',
		answer: 'Yes! You can add password protection to any shared file. The password can be sent separately to recipients for added security.',
		category: 'Security',
		order: 3,
		visible: true
		},
		{
		id: '4',
		question: 'Will I know when someone downloads my file?',
		answer: 'Yes, you\'ll receive email notifications whenever someone downloads your shared file, including timestamp and recipient information.',
		category: 'Notifications',
		order: 4,
		visible: true
		},
		{
		id: '5',
		question: 'Is my data encrypted?',
		answer: 'Absolutely! All files are encrypted both in transit and at rest using military-grade AES-256 encryption.',
		category: 'Security',
		order: 5,
		visible: true
		},
		{
		id: '6',
		question: 'Can I share files with multiple people?',
		answer: 'Yes, you can enter multiple email addresses when sharing a file. Each recipient will receive their own secure download link.',
		category: 'File Sharing',
		order: 6,
		visible: true
		}
	]);

	// About Page Content
	const [aboutMeta, setAboutMeta] = useState({
		title: 'About Us - FileShare',
		description: 'Learn about FileShare mission, team, and commitment to secure file sharing.',
		keywords: 'about us, team, mission, file sharing, company',
		lastUpdated: '2025-01-20'
	});

	const [aboutSections, setAboutSections] = useState([
		{
		id: '1',
		title: 'Our Mission',
		content: 'At FileShare, we believe that sharing files should be simple, secure, and reliable. Our mission is to provide businesses and individuals with a professional file sharing platform that prioritizes security without sacrificing ease of use.',
		order: 1,
		visible: true
		},
		{
		id: '2',
		title: 'Our Story',
		content: 'Founded in 2023, FileShare was born from the frustration of using unreliable file sharing services. Our team of security experts and developers came together to create a platform that businesses can trust with their most important files.',
		order: 2,
		visible: true
		},
		{
		id: '3',
		title: 'Our Values',
		content: 'Security First: Every feature is built with security as the top priority. User Privacy: We never access your files or share your data. Reliability: 99.9% uptime guarantee with enterprise-grade infrastructure. Simplicity: Powerful features that are easy to use.',
		order: 3,
		visible: true
		},
		{
		id: '4',
		title: 'Why Choose FileShare',
		content: 'Unlike other file sharing services, FileShare is built specifically for professional use. We offer advanced features like password protection, custom expiration dates, download tracking, and branded sharing pages.',
		order: 4,
		visible: true
		}
	]);

	const [teamMembers, setTeamMembers] = useState([
		{
			id: '1',
			name: 'Sarah Johnson',
			role: 'CEO & Founder',
			bio: 'Former cybersecurity expert with 10+ years experience in data protection and enterprise security solutions.',
			image: 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg',
			email: 'sarah@fileshare.com',
			linkedin: 'https://linkedin.com/in/sarahjohnson',
			order: 1,
			icon: 'Mail',
			visible: true
		},
		{
			id: '2',
			name: 'Michael Chen',
			role: 'CTO',
			bio: 'Full-stack developer and cloud architecture specialist. Previously led engineering teams at major tech companies.',
			image: 'https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg',
			email: 'michael@fileshare.com',
			linkedin: 'https://linkedin.com/in/michaelchen',
			order: 2,
			visible: true
		},
		{
			id: '3',
			name: 'Emily Rodriguez',
			role: 'Head of Security',
			bio: 'Cybersecurity expert specializing in encryption and secure file transfer protocols. Certified ethical hacker.',
			image: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg',
			email: 'emily@fileshare.com',
			linkedin: 'https://linkedin.com/in/emilyrodriguez',
			order: 3,
			visible: true
		}
	]);

	// Contact Page Content
	const [contactMeta, setContactMeta] = useState({
		title: 'Contact Us - FileShare',
		description: 'Get in touch with FileShare team for support, sales, or partnership inquiries.',
		keywords: 'contact, support, sales, help, file sharing',
		lastUpdated: '2025-01-20'
	});

	const [contactInfo, setContactInfo] = useState([
	]);
	const [contactFormMeta, setContactFormMeta] = useState({
		title: 'Contact Form Configuration',
		description: 'Configure the contact form fields that appear on your website.',
		keywords: 'contact form, fields, configuration',
		lastUpdated: '2025-01-20'
	});
	const [contactFormFields, setContactFormFields] = useState([
		{
			id: '1',
			name: 'name',
			label: 'Full Name',
			type: 'text',
			placeholder: 'Enter your full name',
			required: true,
			visible: true,
			order: 1,
			validation: {
				minLength: 2,
				maxLength: 50
			}
		},
		{
			id: '2',
			name: 'email',
			label: 'Email Address',
			type: 'email',
			placeholder: 'your.email@example.com',
			required: true,
			visible: true,
			order: 2
		},
		{
			id: '3',
			name: 'phone',
			label: 'Phone Number',
			type: 'tel',
			placeholder: '+1 (555) 123-4567',
			required: false,
			visible: true,
			order: 3
		},
		{
			id: '4',
			name: 'company',
			label: 'Company Name',
			type: 'text',
			placeholder: 'Your company name',
			required: false,
			visible: true,
			order: 4
		},
		{
			id: '5',
			name: 'subject',
			label: 'Subject',
			type: 'select',
			placeholder: 'Select a subject',
			required: true,
			visible: true,
			options: ['General Inquiry', 'Technical Support', 'Sales Question', 'Feature Request', 'Bug Report', 'Partnership', 'Other'],
			order: 5
		},
		{
			id: '6',
			name: 'budget',
			label: 'Project Budget',
			type: 'select',
			placeholder: 'Select budget range',
			required: false,
			visible: false,
			options: ['Under $1,000', '$1,000 - $5,000', '$5,000 - $10,000', '$10,000 - $25,000', '$25,000+'],
			order: 6
		},
		{
			id: '7',
			name: 'message',
			label: 'Message',
			type: 'textarea',
			placeholder: 'Please describe your inquiry in detail...',
			required: true,
			visible: true,
			order: 7,
			validation: {
				minLength: 10,
				maxLength: 1000
			}
		},
		{
			id: '8',
			name: 'newsletter',
			label: 'Subscribe to Newsletter',
			type: 'checkbox',
			placeholder: '',
			required: false,
			visible: true,
			order: 8
		},
		{
			id: '9',
			name: 'website',
			label: 'Website URL',
			type: 'url',
			placeholder: 'https://yourwebsite.com',
			required: false,
			visible: false,
			order: 9
		},
		{
			id: '10',
			name: 'employees',
			label: 'Number of Employees',
			type: 'number',
			placeholder: 'Enter number of employees',
			required: false,
			visible: false,
			order: 10,
			validation: {
				minLength: 1,
				maxLength: 10000
			}
		}
	]);


	const tabs = [
		{ id: 'privacy-policy', name: 'Privacy Policy', icon: Shield },
		{ id: 'terms-conditions', name: 'Terms & Conditions', icon: FileText },
		{ id: 'faqs', name: 'FAQs', icon: HelpCircle },
		{ id: 'about', name: 'About Us', icon: Users },
		{ id: 'contact', name: 'Contact Page', icon: Phone },
		{ id: 'contact-form', name: 'Contact Form', icon: Contact }
	];

	// Generic functions for managing sections
	const addSection = (sections, setSections) => {
		const newSection= {
			id: Date.now().toString(),
			title: '',
			content: '',
			visible: true
		};
		setSections([...sections, newSection]);
		setIsEditing(sections.length  + 1);
	};

	const updateSection = (index, updates, sections, setSections) => {
		setSections(sections.map((s,i) => i === index ? { ...s, ...updates } : s));
	};

	const deleteSection = (index, sections, setSections) => {
		setSections(sections.filter((s,i) => i !== index));
	};

	const toggleSectionVisibility = (index, sections, setSections) => {
		setSections(sections.map((s,i) => i === index ? { ...s, visible: !s.visible } : s));
	};


		// Terms section functions
	const updateTermsSection = (index, updates) => {
		setTermsSections(termsSections.map((s,i) => i === index ? { ...s, ...updates } : s));
	};

	const addTermsSubsection = (parentIndex) => {
		const newSubsection= {
			id: `terms-sub-${Date.now()}`,
			title: '',
			content: '',
			visible: true,
			order: 1,
			parentSectionId: parentIndex
		};
		
		setTermsSections(termsSections.map((section,i) => 
		i === parentIndex 
			? { ...section, subsections: [...(section.subsections || []), newSubsection] }
			: section
		));
		setIsEditing(termsSections.length + 1);
	};

	const updateTermsSubsection = (sectionId, subsectionId, updates) => {
		setTermsSections(termsSections.map((section,index) => 
		index === sectionId 
			? {
				...section,
				subsections: (section.subsections || []).map((sub,subIndex) => 
					subIndex === subsectionId ? { ...sub, ...updates } : sub
				)
			}
			: section
		));
	};

	const deleteTermsSubsection = (parentIndex, subIndex) => {
		setTermsSections(termsSections.map((section,i) => 
		i === parentIndex 
			? {
				...section,
				subsections: (section.subsections || []).filter((sub,subI) => subI !== subIndex)
			}
			: section
		));
	};

	const deleteTermsSection = (id) => {
		setTermsSections(termsSections.filter((s,i) => i !== id));
	};

	const toggleTermsSectionVisibility = (id) => {
		setTermsSections(termsSections.map((s,i) => i === id ? { ...s, visible: !s.visible } : s));
	};

	// Privacy section functions
	const updatePrivacySection = (index, updates) => {
		setPrivacyPolicySections(privacyPolicySections.map((s,i) => i === index ? { ...s, ...updates } : s));
	};

	const addPrivacySubsection = (parentIndex) => {
		const newSubsection = {
			id: `privacy-sub-${Date.now()}`,
			title: '',
			content: '',
			visible: true,
			order: 1,
			parentSectionId: parentIndex
		};
		
		setPrivacyPolicySections(privacyPolicySections.map((section,i) => 
		i === parentIndex 
			? { ...section, subsections: [...(section.subsections || []), newSubsection] }
			: section
		));
		setIsEditing(privacyPolicySections.length + 1);
	};

	const updatePrivacySubsection = (index, subsectionIndex, updates) => {
		setPrivacyPolicySections(privacyPolicySections.map((section,i) => 
		i === index 
			? {
				...section,
				subsections: (section.subsections || []).map((sub,subInde) => 
					subInde === subsectionIndex ? { ...sub, ...updates } : sub
				)
			}
			: section
		));
	};

	const deletePrivacySubsection = (sectionIndex, subsectionIndex) => {
		setPrivacyPolicySections(privacyPolicySections.map((section,i) => 
		i === sectionIndex 
			? {
				...section,
				subsections: (section.subsections || []).filter((_,index) => index !== subsectionIndex)
			}
			: section
		));
	};

	const deletePrivacySection = (index) => {
		setPrivacyPolicySections(privacyPolicySections.filter((_,i) => i !== index));
	};

	const togglePrivacySectionVisibility = (index) => {
		setPrivacyPolicySections(privacyPolicySections.map((s,i) => i === index ? { ...s, visible: !s.visible } : s));
	};

	// FAQ functions
	const addFAQ = () => {
		const newFAQ= {
			id: Date.now().toString(),
			question: '',
			answer: '',
			category: 'General',
			visible: true
		};
		setFaqs([...faqs, newFAQ]);
		setIsEditing(faqs.length + 1);
	};

	const updateFAQ = (index, updates) => {
		setFaqs(faqs.map((f,i) => i === index ? { ...f, ...updates } : f));
	};

	const deleteFAQ = (index) => {
		setFaqs(faqs.filter((f,i) => i !== index));
	};

	const toggleFAQVisibility = (index) => {
		setFaqs(faqs.map((f,i) => i === index ? { ...f, visible: !f.visible } : f));
	};

	// Team member functions
	const addTeamMember = () => {
		const newMember = {
			id: Date.now().toString(),
			name: '',
			role: '',
			bio: '',
			image: '',
			email: '',
			linkedin: '',
			visible: true
		};
		setTeamMembers([...teamMembers, newMember]);
		setIsEditing(teamMembers.length + 1);
	};

	const updateTeamMember = (index, updates) => {
		setTeamMembers(teamMembers.map((m,i) => i === index ? { ...m, ...updates } : m));
	};

	const deleteTeamMember = (index) => {
		setTeamMembers(teamMembers.filter((m,i) => i !== index));
	};

	const toggleTeamMemberVisibility = (index) => {
		setTeamMembers(teamMembers.map((m,i) => i === index ? { ...m, visible: !m.visible } : m));
	};

	// Contact info functions
	const addContactInfo = () => {
		const newContact = {
			_id: Date.now().toString(),
			type: 'email',
			label: '',
			value: '',
			icon: 'Mail',
			visible: true
		};
		setContactInfo([...contactInfo, newContact]);
		setIsEditing(contactInfo.length + 1);
	};

	const updateContactInfo = (index, updates) => {
		setContactInfo(contactInfo.map((c,i) => i === index ? { ...c, ...updates } : c));
	};

	const deleteContactInfo = (index) => {
		setContactInfo(contactInfo.filter((c,i) => i !== index));
	};

	const toggleContactVisibility = (index) => {
		setContactInfo(contactInfo.map((c,i) => i === index ? { ...c, visible: !c.visible } : c));
	};

	// Contact form field functions
	const addContactFormField = () => {
		const newField = {
			id: Date.now().toString(),
			name: '',
			label: '',
			type: 'text',
			placeholder: '',
			required: false,
			visible: true,
			order: contactFormFields.length + 1
		};
		setContactFormFields([...contactFormFields, newField]);
		setIsEditing(newField.id);
	};

	const updateContactFormField = (index, updates) => {
		setContactFormFields(contactFormFields.map((f,i) => i === index ? { ...f, ...updates } : f));
	};

	const deleteContactFormField = (index) => {
		setContactFormFields(contactFormFields.filter((f,i) => i !== index));
	};

	const toggleContactFormFieldVisibility = (index) => {
		setContactFormFields(contactFormFields.map((f,i) => i === index ? { ...f, visible: !f.visible } : f));
	};



	// backend connnection...
	const handleSaveLegalSettings = async()=>{
		dispatch(updateLegalSettingContent({
			privacyPolicyMeta,
			privacyPolicySections,
			termsMeta,
			termsSections,
			faqsMeta,
			faqs,
			aboutMeta,
			aboutSections,
			contactMeta,
			contactInfo,
			teamMembers,
			contactFormMeta,
			contactFormFields,
		}))
	}
	useEffect(() => {
		if(LegalSettings){
			setPrivacyPolicyMeta(LegalSettings.privacyPolicyMeta);
			setPrivacyPolicySections(LegalSettings.privacyPolicySections);
			setTermsMeta(LegalSettings.termsMeta);
			setTermsSections(LegalSettings.termsSections);
			setFaqsMeta(LegalSettings.faqsMeta);
			setFaqs(LegalSettings.faqs);
			setAboutMeta(LegalSettings.aboutMeta);
			setAboutSections(LegalSettings.aboutSections);
			setContactMeta(LegalSettings.contactMeta);
			setContactInfo(LegalSettings.contactInfo);
			setTeamMembers(LegalSettings.teamMembers);
			setContactFormMeta(LegalSettings.contactFormMeta);
			setContactFormFields(LegalSettings.contactFormFields);
		}
	},[LegalSettings])
	useEffect(()=>{
		dispatch(fetchLegalSettings());
	},[])
	console.log("Legal Settings: ",LegalSettings);

	// Render page meta editor
	const renderPageMeta = (meta, setMeta) => (
		<div className="bg-gray-50 p-4 rounded-lg mb-6">
			<h4 className="text-md font-medium text-gray-900 mb-4">Page SEO Settings</h4>
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div>
					<label className="block text-sm font-medium text-gray-700 mb-1">Page Title</label>
					<input
						type="text"
						value={meta.title}
						onChange={(e) => setMeta({ ...meta, title: e.target.value })}
						className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
					/>
				</div>
				<div>
					<label className="block text-sm font-medium text-gray-700 mb-1">Last Updated</label>
					<input
						type="date"
						value={meta.lastUpdated}
						onChange={(e) => setMeta({ ...meta, lastUpdated: e.target.value })}
						className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
					/>
				</div>
				<div className="md:col-span-2">
					<label className="block text-sm font-medium text-gray-700 mb-1">Meta Description</label>
					<textarea
						rows={2}
						value={meta.description}
						onChange={(e) => setMeta({ ...meta, description: e.target.value })}
						className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
					/>
				</div>
				<div className="md:col-span-2">
					<label className="block text-sm font-medium text-gray-700 mb-1">Keywords (comma separated)</label>
					<input
						type="text"
						value={meta.keywords}
						onChange={(e) => setMeta({ ...meta, keywords: e.target.value })}
						className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
					/>
				</div>
			</div>
		</div>
	);

	// Render sections editor
	const renderSectionsEditor = (
		sections, 
		setSections, 
		title
	) => (
		<div className="space-y-6">
			<div className="flex justify-between items-center">
				<h3 className="text-lg font-medium text-gray-900">{title}</h3>
				<button
					onClick={() => addSection(sections, setSections)}
					className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
				>
					<Plus className="h-4 w-4 mr-2" />
					Add Section
				</button>
			</div>

			<div className="space-y-4">
				<SortableList
					items={sections}
					onReorder={(newSections) => setSections(newSections)}
					getId={(item) => item._id || item.name || `item-${Math.random()}`}
					renderItem={(section,index) => (
						<div key={index} className={`bg-white shadow rounded-lg p-6 border-l-4 ${section.visible ? 'border-green-400' : 'border-gray-300'}`}>
							<div className="flex justify-between items-start mb-4">
								<div className="flex items-center space-x-3">
									<h4 className="text-md font-medium text-gray-900">
										{section.title || 'New Section'}
									</h4>
									<button
										onClick={() => toggleSectionVisibility(index, sections, setSections)}
										className={`p-1 rounded ${section.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
										title={section.visible ? 'Hide section' : 'Show section'}
									>
										{section.visible ? <Eye className="h-4 w-4" /> : <Eye className="h-4 w-4 opacity-50" />}
									</button>
									<span className={`px-2 py-1 text-xs font-medium rounded-full ${section.visible ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
										{section.visible ? 'Visible' : 'Hidden'}
									</span>
								</div>
								<div className="flex space-x-2">
									<button
										onClick={() => setIsEditing(isEditing === index ? null : index)}
										className="text-indigo-600 hover:text-indigo-900"
									>
										<Edit3 className="h-4 w-4" />
									</button>
									<button
										onClick={() => deleteSection(index, sections, setSections)}
										className="text-red-600 hover:text-red-900"
									>
										<Trash2 className="h-4 w-4" />
									</button>
								</div>
							</div>

							{isEditing === index ? (
								<div className="space-y-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Section Title</label>
										<input
											type="text"
											value={section.title}
											onChange={(e) => updateSection(index, { title: e.target.value }, sections, setSections)}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Section Icon</label>
										<input
											type="text"
											value={section.icon}
											onChange={(e) => updateSection(index, { icon: e.target.value }, sections, setSections)}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Section Icon</label>
										<input
											type="text"
											value={section.icon}
											onChange={(e) => updateSection(index, { icon: e.target.value }, sections, setSections)}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
										<textarea
											rows={6}
											value={section.content}
											onChange={(e) => updateSection(index, { content: e.target.value }, sections, setSections)}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
										<input
											type="number"
											value={section.order}
											onChange={(e) => updateSection(index, { order: parseInt(e.target.value) }, sections, setSections)}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
								</div>
							) : (
								<div className="space-y-2">
									<p className="text-sm text-gray-700">{section.content}</p>
									<div className="text-xs text-gray-500">Order: {section.order}</div>
								</div>
							)}
						</div>
					)}
				/>
			</div>
		</div>
	);

	/* const renderPrivacyPolicy = () => (
		<div className="space-y-6">
			{renderPageMeta(privacyPolicyMeta, setPrivacyPolicyMeta)}
			{renderSectionsEditor(privacyPolicySections, setPrivacyPolicySections, 'Privacy Policy Sections')}
		</div>
	); */
	const renderPrivacyPolicy = () => (
		<div className="space-y-6">
			{renderPageMeta(privacyPolicyMeta, setPrivacyPolicyMeta)}
			
			<div className="flex justify-between items-center">
				<h3 className="text-lg font-medium text-gray-900">Privacy Policy Sections</h3>
				<button
					onClick={() => addSection(privacyPolicySections, setPrivacyPolicySections)}
					className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
				>
					<Plus className="h-4 w-4 mr-2" />
					Add Section
				</button>
			</div>

			<div className="space-y-4">
				{privacyPolicySections.map((section,index) => (
					<div key={index} className={`bg-white shadow rounded-lg p-6 border-l-4 ${section.visible ? 'border-green-400' : 'border-gray-300'}`}>
						<div className="flex justify-between items-start mb-4">
							<div className="flex items-center space-x-3">
								<h4 className="text-md font-medium text-gray-900">
								{section.title || 'New Section'}
								</h4>
								<button
								onClick={() => togglePrivacySectionVisibility(index)}
								className={`p-1 rounded ${section.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
								title={section.visible ? 'Hide section' : 'Show section'}
								>
								{section.visible ? <Eye className="h-4 w-4" /> : <Eye className="h-4 w-4 opacity-50" />}
								</button>
								<span className={`px-2 py-1 text-xs font-medium rounded-full ${section.visible ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
								{section.visible ? 'Visible' : 'Hidden'}
								</span>
							</div>
							<div className="flex space-x-2">
								<button
								onClick={() => setIsEditing(isEditing === index ? null : index)}
								className="text-indigo-600 hover:text-indigo-900"
								>
								<Edit3 className="h-4 w-4" />
								</button>
								<button
								onClick={() => deletePrivacySection(index)}
								className="text-red-600 hover:text-red-900"
								>
								<Trash2 className="h-4 w-4" />
								</button>
							</div>
						</div>

						{isEditing === index ? (
							<div className="space-y-4">
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Section Title</label>
									<input
										type="text"
										value={section.title}
										onChange={(e) => updatePrivacySection(index, { title: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									/>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Section Icon</label>
									<input
										type="text"
										value={section.icon}
										onChange={(e) => updatePrivacySection(index, { icon: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									/>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
									<textarea
										rows={6}
										value={section.content}
										onChange={(e) => updatePrivacySection(index, { content: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									/>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
									<input
										type="number"
										value={section.order}
										onChange={(e) => updatePrivacySection(index, { order: parseInt(e.target.value) })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									/>
								</div>
							</div>
						) : (
							<div className="space-y-2">
								<p className="text-sm text-gray-700">{section.content}</p>
								<div className="text-xs text-gray-500">Order: {section.order}</div>
							</div>
						)}

						{/* Subsections */}
						{section.subsections && section.subsections.length > 0 && (
							<div className="mt-6 pl-6 border-l-2 border-gray-200">
								<div className="flex justify-between items-center mb-4">
									<h5 className="text-sm font-medium text-gray-700">Subsections</h5>
									<button
										onClick={() => addPrivacySubsection(index)}
										className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-indigo-600 bg-indigo-100 hover:bg-indigo-200"
									>
										<Plus className="h-3 w-3 mr-1" />
										Add Subsection
									</button>
								</div>
								
								<div className="space-y-3">
									{section.subsections.map((subsection,subIndex) => (
										<div key={subIndex} className={`bg-gray-50 rounded-lg p-4 border-l-4 ${subsection.visible ? 'border-green-400' : 'border-gray-300'}`}>
											<div className="flex justify-between items-start mb-2">
												<div className="flex items-center space-x-2">
													<div className='w-1/2 mr-2 flex-col space-y-1'>
														<h6 className="text-sm font-medium text-gray-900">
															{subsection.title || 'New Subsection'}
														</h6>
														<h6 className="text-sm font-normal text-gray-600">
															{subsection.content || 'New Subsection'}
														</h6>
														<h6 className="text-sm font-normal text-gray-800">
															{subsection.icon || 'Subsection Icon'}
														</h6>
													</div>
													<button
														onClick={() => updatePrivacySubsection(index, subIndex, { visible: !subsection.visible })}
														className={`p-1 rounded ${subsection.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
													>
														{subsection.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
													</button>
												</div>
												<div className="flex space-x-1">
													<button
														onClick={() => setIsEditing(isEditing === subIndex ? null : subIndex)}
														className="text-indigo-600 hover:text-indigo-900"
													>
														<Edit3 className="h-3 w-3" />
													</button>
													<button
														onClick={() => deletePrivacySubsection(index, subIndex)}
														className="text-red-600 hover:text-red-900"
													>
														<Trash2 className="h-3 w-3" />
													</button>
												</div>
											</div>

											{isEditing === subIndex ? (
												<div className="space-y-3">
												<div>
													<label className="block text-xs font-medium text-gray-700 mb-1">Subsection Title</label>
													<input
													type="text"
													value={subsection.title}
													onChange={(e) => updatePrivacySubsection(index, subIndex, { title: e.target.value })}
													className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
													/>
												</div>
												<div>
													<label className="block text-xs font-medium text-gray-700 mb-1">Subsection Icon</label>
													<input
														type="text"
														value={subsection.icon}
														onChange={(e) => updatePrivacySubsection(index, subIndex, { icon: e.target.value })}
														className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
													/>
												</div>
												<div>
													<label className="block text-xs font-medium text-gray-700 mb-1">Content</label>
													<textarea
													rows={3}
													value={subsection.content}
													onChange={(e) => updatePrivacySubsection(index, subIndex, { content: e.target.value })}
													className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
													/>
												</div>
												<div>
													<label className="block text-xs font-medium text-gray-700 mb-1">Order</label>
													<input
													type="number"
													value={subsection.order}
													onChange={(e) => updatePrivacySubsection(index, subIndex, { order: parseInt(e.target.value) })}
													className="w-20 px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
													/>
												</div>
												</div>
											) : (
												<div className="space-y-1">
													<p className="text-xs text-gray-700">{subsection.content}</p>
													<div className="text-xs text-gray-500">Order: {subsection.order}</div>
												</div>
											)}
										</div>
									))}
								</div>
							</div>
						)}

						{/* Add Subsection Button for sections without subsections */}
						{(!section.subsections || section.subsections.length === 0) && (
							<div className="mt-4 pt-4 border-t border-gray-200">
								<button
									onClick={() => addPrivacySubsection(index)}
									className="inline-flex items-center px-3 py-1 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50"
								>
									<Plus className="h-3 w-3 mr-1" />
									Add Subsection
								</button>
							</div>
						)}
					</div>
				))}
			</div>
		</div>
	);

	/* const renderTermsConditions = () => (
		<div className="space-y-6">
			{renderPageMeta(termsMeta, setTermsMeta)}
			{renderSectionsEditor(termsSections, setTermsSections, 'Terms & Conditions Sections')}
		</div>
	); */
	const renderTermsConditions = () => (
		<div className="space-y-6">
			{renderPageMeta(termsMeta, setTermsMeta)}
			
			<div className="flex justify-between items-center">
				<h3 className="text-lg font-medium text-gray-900">Terms & Conditions Sections</h3>
				<button
					onClick={() => addSection(termsSections, setTermsSections)}
					className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
				>
					<Plus className="h-4 w-4 mr-2" />
					Add Section
				</button>
			</div>

			<div className="space-y-4">
				{termsSections.map((section,parentIndex) => (
					<div key={parentIndex} className={`bg-white shadow rounded-lg p-6 border-l-4 ${section.visible ? 'border-green-400' : 'border-gray-300'}`}>
						<div className="flex justify-between items-start mb-4">
							<div className="flex items-center space-x-3">
								<h4 className="text-md font-medium text-gray-900">
									{section.title || 'New Section'}
								</h4>
								<button
									onClick={() => toggleTermsSectionVisibility(parentIndex)}
									className={`p-1 rounded ${section.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
									title={section.visible ? 'Hide section' : 'Show section'}
								>
									{section.visible ? <Eye className="h-4 w-4" /> : <Eye className="h-4 w-4 opacity-50" />}
								</button>
								<span className={`px-2 py-1 text-xs font-medium rounded-full ${section.visible ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
									{section.visible ? 'Visible' : 'Hidden'}
								</span>
							</div>
							<div className="flex space-x-2">
								<button
									onClick={() => setIsEditing(isEditing === parentIndex ? null : parentIndex)}
									className="text-indigo-600 hover:text-indigo-900"
								>
									<Edit3 className="h-4 w-4" />
								</button>
								<button
									onClick={() => deleteTermsSection(parentIndex)}
									className="text-red-600 hover:text-red-900"
								>
									<Trash2 className="h-4 w-4" />
								</button>
							</div>
						</div>

						{isEditing === parentIndex ? (
							<div className="space-y-4">
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Section Title</label>
									<input
										type="text"
										value={section.title}
										onChange={(e) => updateTermsSection(parentIndex, { title: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									/>
								</div>
								<div>
								<label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
								<textarea
									rows={6}
									value={section.content}
									onChange={(e) => updateTermsSection(parentIndex, { content: e.target.value })}
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
								/>
								</div>
								<div>
								<label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
								<input
									type="number"
									value={section.order}
									onChange={(e) => updateTermsSection(parentIndex, { order: parseInt(e.target.value) })}
									className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
								/>
								</div>
							</div>
						) : (
							<div className="space-y-2">
								<p className="text-sm text-gray-700">{section.content}</p>
								<div className="text-xs text-gray-500">Order: {section.order}</div>
							</div>
						)}

						{/* Subsections */}
						{section.subsections && section.subsections.length > 0 && (
							<div className="mt-6 pl-6 border-l-2 border-gray-200">
								<div className="flex justify-between items-center mb-4">
									<h5 className="text-sm font-medium text-gray-700">Subsections</h5>
									<button
										onClick={() => addTermsSubsection(parentIndex)}
										className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-indigo-600 bg-indigo-100 hover:bg-indigo-200"
									>
										<Plus className="h-3 w-3 mr-1" />
										Add Subsection
									</button>
								</div>
								
								<div className="space-y-3">
									{section.subsections.map((subsection,subIndex) => (
										<div key={subIndex} className={`bg-gray-50 rounded-lg p-4 border-l-4 ${subsection.visible ? 'border-green-400' : 'border-gray-300'}`}>
											<div className="flex justify-between items-start mb-2">
												<div className="flex items-center space-x-2">
													<div className='w-1/2 mr-2 flex-col space-y-1'>
														<h6 className="text-sm font-medium text-gray-900">
															{subsection.title || 'New Subsection'}
														</h6>
														<h6 className="text-sm font-normal text-gray-600">
															{subsection.content || 'New Subsection'}
														</h6>
														<h6 className="text-sm font-normal text-gray-800">
															{subsection.icon || 'Subsection Icon'}
														</h6>
													</div>
													<button
														onClick={() => updateTermsSubsection(parentIndex, subIndex, { visible: !subsection.visible })}
														className={`p-1 rounded ${subsection.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
													>
														{subsection.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
													</button>
												</div>
												<div className="flex space-x-1">
													<button
														onClick={() => setIsEditing(isEditing === subIndex ? null : subIndex)}
														className="text-indigo-600 hover:text-indigo-900"
													>
														<Edit3 className="h-3 w-3" />
													</button>
													<button
														onClick={() => deleteTermsSubsection(parentIndex, subIndex)}
														className="text-red-600 hover:text-red-900"
													>
														<Trash2 className="h-3 w-3" />
													</button>
												</div>
											</div>

											{isEditing === subIndex ? (
												<div className="space-y-3">
													<div>
														<label className="block text-xs font-medium text-gray-700 mb-1">Subsection Title</label>
														<input
															type="text"
															value={subsection.title}
															onChange={(e) => updateTermsSubsection(parentIndex, subIndex, { title: e.target.value })}
															className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
														/>
													</div>
													<div>
														<label className="block text-xs font-medium text-gray-700 mb-1">Subsection Icon</label>
														<input
															type="text"
															value={subsection.icon}
															onChange={(e) => updateTermsSubsection(parentIndex, subIndex, { icon: e.target.value })}
															className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
														/>
													</div>
													<div>
														<label className="block text-xs font-medium text-gray-700 mb-1">Content</label>
														<textarea
														rows={3}
														value={subsection.content}
														onChange={(e) => updateTermsSubsection(parentIndex, subIndex, { content: e.target.value })}
														className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
														/>
													</div>
													<div>
														<label className="block text-xs font-medium text-gray-700 mb-1">Order</label>
														<input
														type="number"
														value={subsection.order}
														onChange={(e) => updateTermsSubsection(parentIndex, subIndex, { order: parseInt(e.target.value) })}
														className="w-20 px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
														/>
													</div>
												</div>
											) : (
												<div className="space-y-1">
													<p className="text-xs text-gray-700">{subsection.content}</p>
													<div className="text-xs text-gray-500">Order: {subsection.order}</div>
												</div>
											)}
										</div>
									))}
								</div>
							</div>
						)}

						{/* Add Subsection Button for sections without subsections */}
						{(!section.subsections || section.subsections.length === 0) && (
							<div className="mt-4 pt-4 border-t border-gray-200">
								<button
								onClick={() => addTermsSubsection(parentIndex)}
								className="inline-flex items-center px-3 py-1 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50"
								>
								<Plus className="h-3 w-3 mr-1" />
								Add Subsection
								</button>
							</div>
						)}
					</div>
				))}
			</div>
		</div>
	);

	const renderFAQs = () => (
		<div className="space-y-6">
			{renderPageMeta(faqsMeta, setFaqsMeta)}
			
			<div className="flex justify-between items-center">
				<h3 className="text-lg font-medium text-gray-900">FAQ Management</h3>
				<button
					onClick={addFAQ}
					className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
				>
					<Plus className="h-4 w-4 mr-2" />
					Add FAQ
				</button>
			</div>

			<div className="space-y-4">
				{faqs.map((faq,index) => (
					<div key={index} className={`bg-white shadow rounded-lg p-6 border-l-4 ${faq.visible ? 'border-green-400' : 'border-gray-300'}`}>
						<div className="flex justify-between items-start mb-4">
							<div className="flex items-center space-x-3">
								<h4 className="text-md font-medium text-gray-900">
									{faq.question || 'New FAQ'}
								</h4>
								<button
									onClick={() => toggleFAQVisibility(index)}
									className={`p-1 rounded ${faq.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
								>
									{faq.visible ? <Eye className="h-4 w-4" /> : <Eye className="h-4 w-4 opacity-50" />}
								</button>
								<span className={`px-2 py-1 text-xs font-medium rounded-full ${faq.visible ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
									{faq.visible ? 'Visible' : 'Hidden'}
								</span>
								<span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
									{faq.category}
								</span>
							</div>
							<div className="flex space-x-2">
								<button
									onClick={() => setIsEditing(isEditing === index ? null : index)}
									className="text-indigo-600 hover:text-indigo-900"
								>
									<Edit3 className="h-4 w-4" />
								</button>
								<button
									onClick={() => deleteFAQ(index)}
									className="text-red-600 hover:text-red-900"
								>
									<Trash2 className="h-4 w-4" />
								</button>
							</div>
						</div>

						{isEditing === index ? (
							<div className="space-y-4">
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Question</label>
									<input
										type="text"
										value={faq.question}
										onChange={(e) => updateFAQ(index, { question: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									/>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Answer</label>
									<textarea
										rows={4}
										value={faq.answer}
										onChange={(e) => updateFAQ(index, { answer: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									/>
								</div>
								<div className="grid grid-cols-2 gap-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
										<select
										value={faq.category}
										onChange={(e) => updateFAQ(index, { category: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										>
											<option value="General">General</option>
											<option value="File Sharing">File Sharing</option>
											<option value="Security">Security</option>
											<option value="Notifications">Notifications</option>
											<option value="Account">Account</option>
											<option value="Billing">Billing</option>
										</select>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
										<input
											type="number"
											value={faq.order}
											onChange={(e) => updateFAQ(index, { order: parseInt(e.target.value) })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
								</div>
							</div>
						) : (
							<div className="space-y-2">
								<p className="text-sm text-gray-700">{faq.answer}</p>
								<div className="text-xs text-gray-500">Order: {faq.order}</div>
							</div>
						)}
					</div>
				))}
			</div>
		</div>
	);

	const renderAboutUs = () => (
		<div className="space-y-6">
			{renderPageMeta(aboutMeta, setAboutMeta)}
			{renderSectionsEditor(aboutSections, setAboutSections, 'About Us Sections')}
			
			{/* Team Members Section */}
			<div className="border-t pt-6">
				<div className="flex justify-between items-center mb-6">
				<h3 className="text-lg font-medium text-gray-900">Team Members</h3>
				<button
					onClick={addTeamMember}
					className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
				>
					<Plus className="h-4 w-4 mr-2" />
					Add Team Member
				</button>
				</div>

				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
				{teamMembers.map((member,index) => (
					<div key={index} className={`bg-white shadow rounded-lg p-6 border-l-4 ${member.visible ? 'border-green-400' : 'border-gray-300'}`}>
					<div className="flex justify-between items-start mb-4">
						<div className="flex items-center space-x-3">
							<h4 className="text-md font-medium text-gray-900">
								{member.name || 'New Team Member'}
							</h4>
							<button
								onClick={() => toggleTeamMemberVisibility(index)}
								className={`p-1 rounded ${member.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
							>
								{member.visible ? <Eye className="h-4 w-4" /> : <Eye className="h-4 w-4 opacity-50" />}
							</button>
						</div>
						<div className="flex space-x-2">
							<button
								onClick={() => setIsEditing(isEditing === index ? null : index)}
								className="text-indigo-600 hover:text-indigo-900"
							>
								<Edit3 className="h-4 w-4" />
							</button>
							<button
								onClick={() => deleteTeamMember(index)}
								className="text-red-600 hover:text-red-900"
							>
								<Trash2 className="h-4 w-4" />
							</button>
						</div>
					</div>

					{isEditing === index ? (
						<div className="space-y-4">
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
							<input
							type="text"
							value={member.name}
							onChange={(e) => updateTeamMember(index, { name: e.target.value })}
							className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
							/>
						</div>
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
							<input
							type="text"
							value={member.role}
							onChange={(e) => updateTeamMember(index, { role: e.target.value })}
							className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
							/>
						</div>
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
							<textarea
							rows={3}
							value={member.bio}
							onChange={(e) => updateTeamMember(index, { bio: e.target.value })}
							className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
							/>
						</div>
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
							<input
							type="url"
							value={member.image}
							onChange={(e) => updateTeamMember(index, { image: e.target.value })}
							className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
							/>
						</div>
						<div className="grid grid-cols-2 gap-4">
							<div>
							<label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
							<input
								type="email"
								value={member.email}
								onChange={(e) => updateTeamMember(index, { email: e.target.value })}
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
							/>
							</div>
							<div>
							<label className="block text-sm font-medium text-gray-700 mb-1">LinkedIn</label>
							<input
								type="url"
								value={member.linkedin}
								onChange={(e) => updateTeamMember(index, { linkedin: e.target.value })}
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
							/>
							</div>
						</div>
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
							<input
								type="number"
								value={member.order}
								onChange={(e) => updateTeamMember(index, { order: parseInt(e.target.value) })}
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
							/>
						</div>
						</div>
					) : (
						<div className="space-y-2">
							<div className="flex items-center space-x-3 mb-3">
								{member.image && (
								<img src={member.image} alt={member.name} className="w-12 h-12 rounded-full object-cover" />
								)}
								<div>
								<p className="font-medium text-gray-900">{member.role}</p>
								<p className="text-sm text-gray-600">{member.email}</p>
								</div>
							</div>
							<p className="text-sm text-gray-700">{member.bio}</p>
							<div className="text-xs text-gray-500">Order: {member.order}</div>
						</div>
					)}
					</div>
				))}
				</div>
			</div>
		</div>
	);

	const renderContactPage = () => (
		<div className="space-y-6">
			{renderPageMeta(contactMeta, setContactMeta)}
			
			<div className="flex justify-between items-center">
				<h3 className="text-lg font-medium text-gray-900">Contact Information</h3>
				<button
					onClick={addContactInfo}
					className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
				>
					<Plus className="h-4 w-4 mr-2" />
					Add Contact Info
				</button>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
				{contactInfo.map((contact,index) => (
					<div key={index} className={`bg-white shadow rounded-lg p-6 border-l-4 ${contact.visible ? 'border-green-400' : 'border-gray-300'}`}>
						<div className="flex justify-between items-start mb-4">
							<div className="flex items-center space-x-3">
								<h4 className="text-md font-medium text-gray-900">
								{contact.label || 'New Contact Info'}
								</h4>
								<button
									onClick={() => toggleContactVisibility(index)}
									className={`p-1 rounded ${contact.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
								>
									{contact.visible ? <Eye className="h-4 w-4" /> : <Eye className="h-4 w-4 opacity-50" />}
								</button>
								<span className={`px-2 py-1 text-xs font-medium rounded-full ${contact.visible ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
									{contact.visible ? 'Visible' : 'Hidden'}
								</span>
							</div>
							<div className="flex space-x-2">
								<button
									onClick={() => setIsEditing(isEditing === index ? null : index)}
									className="text-indigo-600 hover:text-indigo-900"
								>
								<Edit3 className="h-4 w-4" />
								</button>
								<button
									onClick={() => deleteContactInfo(index)}
									className="text-red-600 hover:text-red-900"
								>
									<Trash2 className="h-4 w-4" />
								</button>
							</div>
						</div>

						{isEditing === index ? (
							<div className="space-y-4">
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Label</label>
									<input
										type="text"
										value={contact.label}
										onChange={(e) => updateContactInfo(index, { label: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									/>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
									<select
										value={contact.type}
										onChange={(e) => updateContactInfo(index, { type: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									>
										<option value="email">Email</option>
										<option value="phone">Phone</option>
										<option value="address">Address</option>
										<option value="hours">Business Hours</option>
										<option value="social">Social Media</option>
									</select>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Value</label>
									<textarea
										rows={3}
										value={contact.value}
										onChange={(e) => updateContactInfo(contact.id, { value: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									/>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Icon Name</label>
									<input
										type="text"
										value={contact.icon}
										onChange={(e) => updateContactInfo(contact.id, { icon: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										placeholder="Mail, Phone, MapPin, Clock, etc."
									/>
								</div>
							</div>
						) : (
							<div className="space-y-2">
								<div className="flex items-start space-x-3">
									<div className="flex-shrink-0 w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
										<span className="text-indigo-600 text-sm font-medium">
										{contact.icon.charAt(0)}
										</span>
									</div>
									<div className="flex-1">
										<p className="text-sm text-gray-700 whitespace-pre-line">{contact.value}</p>
										<p className="text-xs text-gray-500 mt-1">Type: {contact.type}</p>
									</div>
								</div>
							</div>
						)}
					</div>
				))}
			</div>
			
		</div>
	);
	const renderContactForm = () => (
		<div className="space-y-6">
			{renderPageMeta(contactFormMeta, setContactFormMeta)}
			
			<div className="flex justify-between items-center">
				<h3 className="text-lg font-medium text-gray-900">Contact Form Fields</h3>
				<button
					onClick={addContactFormField}
					className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
				>
					<Plus className="h-4 w-4 mr-2" />
					Add Field
				</button>
			</div>

			<div className="space-y-4">
				{contactFormFields.map((field,index) => (
					<div key={index} className={`bg-white shadow rounded-lg p-6 border-l-4 ${field.visible ? 'border-green-400' : 'border-gray-300'}`}>
						<div className="flex justify-between items-start mb-4">
							<div className="flex items-center space-x-3">
								<h4 className="text-md font-medium text-gray-900">
									{field.label || 'New Field'}
								</h4>
								<button
									onClick={() => toggleContactFormFieldVisibility(index)}
									className={`p-1 rounded ${field.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
									title={field.visible ? 'Hide field' : 'Show field'}
								>
									{field.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
								</button>
								<span className={`px-2 py-1 text-xs font-medium rounded-full ${field.visible ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
									{field.visible ? 'Visible' : 'Hidden'}
								</span>
								{field.required && (
									<span className="px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">
										Required
									</span>
								)}
								<span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
									{field.type}
								</span>
							</div>
							<div className="flex space-x-2">
								<button
									onClick={() => setIsEditing(isEditing === index ? null : index)}
									className="text-indigo-600 hover:text-indigo-900"
								>
									<Edit3 className="h-4 w-4" />
								</button>
								<button
									onClick={() => deleteContactFormField(index)}
									className="text-red-600 hover:text-red-900"
								>
									<Trash2 className="h-4 w-4" />
								</button>
							</div>
						</div>

						{isEditing === index ? (
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Field Name</label>
									<input
										type="text"
										value={field.name}
										onChange={(e) => updateContactFormField(index, { name: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										placeholder="fieldName (no spaces)"
									/>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Label</label>
									<input
										type="text"
										value={field.label}
										onChange={(e) => updateContactFormField(index, { label: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										placeholder="Field Label"
									/>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Field Type</label>
									<select
										value={field.type}
										onChange={(e) => updateContactFormField(index, { type: e.target.value})}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									>
										<option value="text">Text</option>
										<option value="email">Email</option>
										<option value="tel">Phone</option>
										<option value="number">Number</option>
										<option value="url">URL</option>
										<option value="textarea">Textarea</option>
										<option value="select">Select Dropdown</option>
										<option value="checkbox">Checkbox</option>
									</select>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
									<input
										type="number"
										value={field.order}
										onChange={(e) => updateContactFormField(index, { order: parseInt(e.target.value) })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
									/>
								</div>
								<div className="md:col-span-2">
									<label className="block text-sm font-medium text-gray-700 mb-1">Placeholder</label>
									<input
										type="text"
										value={field.placeholder}
										onChange={(e) => updateContactFormField(index, { placeholder: e.target.value })}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										placeholder="Enter placeholder text"
									/>
								</div>
								{field.type === 'select' && (
									<div className="md:col-span-2">
										<label className="block text-sm font-medium text-gray-700 mb-1">Options (one per line)</label>
										<textarea
											rows={4}
											value={field.options?.join('\n') || ''}
											onChange={(e) => updateContactFormField(index, { options: e.target.value.split('\n').filter(o => o.trim()) })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
											placeholder="Option 1&#10;Option 2&#10;Option 3"
										/>
									</div>
								)}
								{(field.type === 'text' || field.type === 'textarea' || field.type === 'number') && (
								<div className="md:col-span-2">
									<label className="block text-sm font-medium text-gray-700 mb-1">Validation</label>
									<div className="grid grid-cols-2 gap-4">
										<div>
											<label className="block text-xs text-gray-600 mb-1">Min Length</label>
											<input
												type="number"
												value={field.validation?.minLength || ''}
												onChange={(e) => updateContactFormField(index, { 
													validation: { ...field.validation, minLength: e.target.value ? parseInt(e.target.value) : undefined }
												})}
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
												placeholder="Min"
											/>
										</div>
										<div>
											<label className="block text-xs text-gray-600 mb-1">Max Length</label>
											<input
												type="number"
												value={field.validation?.maxLength || ''}
												onChange={(e) => updateContactFormField(index, { 
													validation: { ...field.validation, maxLength: e.target.value ? parseInt(e.target.value) : undefined }
												})}
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
												placeholder="Max"
											/>
										</div>
									</div>
								</div>
								)}
								<div className="md:col-span-2 flex items-center space-x-6">
									<div className="flex items-center">
										<input
											type="checkbox"
											id={`required-${index}`}
											checked={field.required}
											onChange={(e) => updateContactFormField(index, { required: e.target.checked })}
											className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
										/>
										<label htmlFor={`required-${index}`} className="ml-2 text-sm text-gray-700">
											Required Field
										</label>
									</div>
									<div className="flex items-center">
										<input
											type="checkbox"
											id={`visible-${index}`}
											checked={field.visible}
											onChange={(e) => updateContactFormField(index, { visible: e.target.checked })}
											className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
										/>
										<label htmlFor={`visible-${index}`} className="ml-2 text-sm text-gray-700">
											Visible on Form
										</label>
									</div>
								</div>
							</div>
						) : (
							<div className="space-y-2">
								<div className="flex items-center space-x-4 text-sm text-gray-600">
									<span><strong>Name:</strong> {field.name}</span>
									<span><strong>Order:</strong> {field.order}</span>
									{field.validation?.minLength && (
										<span><strong>Min:</strong> {field.validation.minLength}</span>
									)}
									{field.validation?.maxLength && (
										<span><strong>Max:</strong> {field.validation.maxLength}</span>
									)}
								</div>
								<p className="text-sm text-gray-700">{field.placeholder}</p>
								{field.options && (
									<div className="text-sm text-gray-600">
										<strong>Options:</strong> {field.options.join(', ')}
									</div>
								)}
							</div>
						)}
					</div>
				))}
			</div>

			{/* Form Preview */}
			<div className="border-t pt-6">
				<h4 className="text-lg font-medium text-gray-900 mb-4">Form Preview</h4>
				<div className="bg-gray-50 p-6 rounded-lg">
					<div className="max-w-2xl mx-auto bg-white p-6 rounded-lg shadow">
						<h3 className="text-xl font-bold text-gray-900 mb-6">Contact Us</h3>
						<div className="space-y-4">
							{contactFormFields.filter(f => f.visible).map((field,index) => (
								<div key={index}>
										<label className="block text-sm font-medium text-gray-700 mb-1">
											{field.label}
											{field.required && <span className="text-red-500 ml-1">*</span>}
										</label>
									{field.type === 'textarea' ? (
										<textarea
											rows={4}
											placeholder={field.placeholder}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
											disabled
										/>
									) : field.type === 'select' ? (
										<select
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
											disabled
										>
											<option value="">{field.placeholder}</option>
											{field.options?.map((option, idx) => (
												<option key={idx} value={option}>{option}</option>
											))}
										</select>
									) : field.type === 'checkbox' ? (
										<div className="flex items-center">
											<input
												type="checkbox"
												className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
												disabled
											/>
											<span className="ml-2 text-sm text-gray-700">{field.label}</span>
										</div>
									) : (
										<input
											type={field.type}
											placeholder={field.placeholder}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
											disabled
										/>
									)}
								</div>
								))}
							<button
								type="button"
								className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md font-medium hover:bg-indigo-700 transition-colors cursor-not-allowed opacity-75"
								disabled
							>
								Send Message
							</button>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-semibold text-gray-900">Website Pages Management</h1>
				<div className="flex space-x-3">
					<button className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
						<Globe className="h-4 w-4 mr-2" />
						Preview Website
					</button>
					<button 
						onClick={handleSaveLegalSettings}
						className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
						<Save className="h-4 w-4 mr-2" />
						Publish Changes
					</button>
				</div>
			</div>

			{/* Tab Navigation */}
			<div className="bg-white shadow rounded-lg">
				<div className="border-b border-gray-200">
				<nav className="-mb-px flex space-x-8 px-6" aria-label="Tabs">
					{tabs.map((tab) => {
						const Icon = tab.icon;
						return (
							<button
								key={tab.id}
								onClick={() => setActiveTab(tab.id)}
								className={`${
									activeTab === tab.id
									? 'border-indigo-500 text-indigo-600'
									: 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
								} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
							>
								<Icon className="h-4 w-4 mr-2" />
								{tab.name}
							</button>
						);
					})}
				</nav>
				</div>

				<div className="p-6">
					{activeTab === 'privacy-policy' && renderPrivacyPolicy()}
					{activeTab === 'terms-conditions' && renderTermsConditions()}
					{activeTab === 'faqs' && renderFAQs()}
					{activeTab === 'about' && renderAboutUs()}
					{activeTab === 'contact' && renderContactPage()}
					{activeTab === 'contact-form' && renderContactForm()}
				</div>
			</div>
		</div>
	);
};