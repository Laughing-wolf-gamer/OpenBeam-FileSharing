import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
	Save, 
	Plus, 
	Trash2, 
	Edit3, 
	Eye, 
	Globe, 
	FileText, 
	Shield, 
	HelpCircle, 
	Users, 
	Phone, 
	EyeOff, 
	Contact, 
	Database, 
	Settings, 
	Share2, 
	ShieldCheck, 
	Clock, 
	CheckCircle, 
	AlertTriangle, 
	Scale, 
	Handshake, 
	UserCheck, 
	FolderOpen, 
	Ban, 
	ShieldX,
	Tag, 
	UserCircle,
	CreditCard,
	FolderUp,
	Bell
} from 'lucide-react';
import { fetchLegalSettings, removeTeamMemberById, updateAboutUsTeamMember, updateLegalSettingContent, updateTeamMemberVisiblity } from '../store-slice/legal-slice';
import { SortableList } from '../components/helpers/SortableList';
import Spinner from '../components/helpers/Spinner';
import { fetchFullMedia } from '../store-slice/media-slice';
const iconOptions = [
	{ name: 'Database', icon: <Database className="w-5 h-5" /> },
	{ name: 'Settings', icon: <Settings className="w-5 h-5" /> },
	{ name: 'Share2', icon: <Share2 className="w-5 h-5" /> },
	{ name: 'ShieldCheck', icon: <ShieldCheck className="w-5 h-5" /> },
	{ name: 'Clock', icon: <Clock className="w-5 h-5" /> },
	{ name: 'CheckCircle', icon: <CheckCircle className="w-5 h-5" /> },
	{ name: 'FileText', icon: <FileText className="w-5 h-5" /> },
	{ name: 'Scale', icon: <Scale className="w-5 h-5" /> },
	{ name: 'Shield', icon: <Shield className="w-5 h-5" /> },
	{ name: 'AlertTriangle', icon: <AlertTriangle className="w-5 h-5" /> },
	{ name: 'Handshake', icon: <Handshake className="w-5 h-5" /> },
	{ name: 'UserCheck', icon: <UserCheck className="w-5 h-5" /> },
	{ name: 'FolderOpen', icon: <FolderOpen className="w-5 h-5" /> },
	{ name: 'Ban', icon: <Ban className="w-5 h-5" /> },
	{ name: 'ShieldX', icon: <ShieldX className="w-5 h-5" /> },
	{ name: 'HelpCircle', icon: <HelpCircle className="w-5 h-5" /> },
	{ name: 'FolderUp', icon: <FolderUp className="w-5 h-5" /> },
	{ name: 'Bell', icon: <Bell className="w-5 h-5" /> },
	{ name: 'UserCircle', icon: <UserCircle className="w-5 h-5" /> },
	{ name: 'CreditCard', icon: <CreditCard className="w-5 h-5" /> },
];
export const WebsitePages = () => {
	const{
		isLoading,
		LegalSettings
	} = useSelector(state => state.legalSetting)
	const {
		medias,
	} = useSelector(state=> state.media);
	const dispatch = useDispatch();
	useEffect(()=>{
		dispatch(fetchFullMedia({ page: 1, limit:100}));
	},[])
	const [activeTab, setActiveTab] = useState('privacy-policy');
	const [isEditing, setIsEditing] = useState(null);
	const [isSubEditing, setSubIsEditing] = useState(null);

	// Privacy Policy Sections
	const [privacyPolicyMeta, setPrivacyPolicyMeta] = useState(null);

	const [privacyPolicySections, setPrivacyPolicySections] = useState([
		/* {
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
		} */
	]);

	// Terms and Conditions Sections
	const [termsMeta, setTermsMeta] = useState(null);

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


	// FAQs
	const [faqsMeta, setFaqsMeta] = useState({
		title: 'Frequently Asked Questions - FileShare',
		description: 'Find answers to common questions about FileShare file sharing platform.',
		keywords: 'FAQ, help, file sharing, support, questions',
		lastUpdated: '2025-01-20'
	});
	const [faqCategories, setFaqCategories] = useState([
		{ name: 'General', icon: 'HelpCircle' },
		{ name: 'File Sharing', icon: 'FolderUp' },
		{ name: 'Security', icon: 'ShieldCheck' },
		{ name: 'Notifications', icon: 'Bell' },
		{ name: 'Account', icon: 'UserCircle' },
		{ name: 'Billing', icon: 'CreditCard' },
	]);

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
	const [aboutMeta, setAboutMeta] = useState({});

	const [aboutSections, setAboutSections] = useState([]);

	const [teamMembers, setTeamMembers] = useState([]);

	// Contact Page Content
	const [contactFormMeta, setContactFormMeta] = useState({});

	// Cookie Policy Content
	const [cookiePolicy, setCookiePolicy] = useState({
		version: '',
		effectiveDate: '',
		lastUpdated: '',
		generalInfo: {
			whatAreCookies: '',
			whyWeUseCookies: '',
			howToControlCookies: '',
			cookieConsent: ''
		},
		categories: []
	});


	const tabs = [
		{ id: 'privacy-policy', name: 'Privacy Policy', icon: Shield },
		{ id: 'terms-conditions', name: 'Terms & Conditions', icon: FileText },
		{ id: 'faqs', name: 'FAQs', icon: HelpCircle },
		{ id: 'about', name: 'About Us', icon: Users },
		{ id: 'contact-form', name: 'Contact Form', icon: Phone },
		{ id: 'cookie-policy', name: 'Cookie Policy', icon: ShieldCheck }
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
		setSubIsEditing(termsSections.length + 1);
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
		setSubIsEditing(privacyPolicySections.length + 1);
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
	// Contact form field functions
	const addContactFormInfo = () => {
		const newField = {
			id: Date.now().toString(),
			type:'text',
			label:'',
			value:'',
			icon:'',
			link:'',
			description:'',
			visible:true,
			order: contactFormMeta.contactInfo.length + 1
		};
		setContactFormMeta({...contactFormMeta,contactInfo:[...contactFormMeta.contactInfo, newField]});
		setIsEditing(contactFormMeta.contactInfo.length + 1);
	};

	const updateContactFormInfo = (index, updates) => {
		setContactFormMeta({...contactFormMeta,contactInfo:contactFormMeta.contactInfo.map((f,i) => i === index ? { ...f, ...updates } : f)});
	};

	const deleteContactFormInfo = (index) => {
		setContactFormMeta({...contactFormMeta,contactInfo:contactFormMeta.contactInfo.filter((f,i) => i !== index)});
	};

	const toggleContactFormInfoVisibility = (index) => {
		setContactFormMeta({...contactFormMeta,contactInfo:contactFormMeta.contactInfo.map((f,i) => i === index ? { ...f, visible: !f.visible } : f)});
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
			faqCategories,
			aboutMeta,
			aboutSections,
			contactFormMeta,
			cookiePolicy,
		}))
	}
	const handleSaveTeamMembersSettings = async(index)=>{
		const teamMember = teamMembers[index];
		console.log("teamMember",teamMember);
		/* const formData = new FormData();
		formData.append("name",teamMember.name);
		formData.append("role",teamMember.role);
		formData.append("bio",teamMember.bio);
		formData.append("linkedin",teamMember.linkedin);
		formData.append("email",teamMember.email);
		formData.append("visible",JSON.stringify(teamMember.visible));
		formData.append("index",JSON.stringify(index));
		formData.append("image",teamMember.image); */
		dispatch(updateAboutUsTeamMember({...teamMember,index}))
	}
	const removeTeamMember = (id) => {
		dispatch(removeTeamMemberById(id))
	}
	const toggleTeamMemberVisible = (id) => {
		dispatch(updateTeamMemberVisiblity(id))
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
			setTeamMembers(LegalSettings.teamMembers);
			if(LegalSettings.faqCategories){
				setFaqCategories(LegalSettings.faqCategories);
			}
			if(LegalSettings.contactFormMeta){
				setContactFormMeta(LegalSettings.contactFormMeta)
			}
			if(LegalSettings.cookiePolicy){
				setCookiePolicy(prev => ({
					version: LegalSettings.cookiePolicy.version || prev.version,
					effectiveDate: LegalSettings.cookiePolicy.effectiveDate ? LegalSettings.cookiePolicy.effectiveDate.substring(0,10) : prev.effectiveDate,
					lastUpdated: LegalSettings.cookiePolicy.lastUpdated ? LegalSettings.cookiePolicy.lastUpdated.substring(0,10) : prev.lastUpdated,
					generalInfo: {
						whatAreCookies: LegalSettings.cookiePolicy.generalInfo?.whatAreCookies || '',
						whyWeUseCookies: LegalSettings.cookiePolicy.generalInfo?.whyWeUseCookies || '',
						howToControlCookies: LegalSettings.cookiePolicy.generalInfo?.howToControlCookies || '',
						cookieConsent: LegalSettings.cookiePolicy.generalInfo?.cookieConsent || ''
					},
					categories: LegalSettings.cookiePolicy.categories || []
				}));
			}
		}
	},[LegalSettings])
	useEffect(()=>{
		dispatch(fetchLegalSettings());
	},[])

	// Render page meta editor
	const renderPageMeta = (meta, setMeta) => (
		<div className="bg-gray-50 p-4 rounded-lg mb-6">
			<h4 className="text-md font-medium text-gray-900 mb-4">Page SEO Settings</h4>
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div>
					<label className="block text-sm font-medium text-gray-700 mb-1">Page Title</label>
					<input
						type="text"
						value={meta?.title}
						onChange={(e) => setMeta({ ...meta, title: e.target.value })}
						className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
					/>
				</div>
				<div>
					<label className="block text-sm font-medium text-gray-700 mb-1">Last Updated</label>
					<input
						type="date"
						value={meta?.lastUpdated.substring(0, 10) || ''}
						onChange={(e) => setMeta({ ...meta, lastUpdated: e.target.value })}
						className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
					/>
				</div>
				<div className="md:col-span-2">
					<label className="block text-sm font-medium text-gray-700 mb-1">Meta Description</label>
					<textarea
						rows={2}
						value={meta?.description}
						onChange={(e) => setMeta({ ...meta, description: e.target.value })}
						className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
					/>
				</div>
				<div className="md:col-span-2">
					<label className="block text-sm font-medium text-gray-700 mb-1">Keywords (comma separated)</label>
					<input
						type="text"
						value={meta?.keywords}
						onChange={(e) => setMeta({ ...meta, keywords: e.target.value })}
						className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
					/>
				</div>
			</div>
		</div>
	);

	// Render sections editor
	const renderSectionsEditor = (sections, setSections, title) => (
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
										<label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
										<textarea
											rows={6}
											value={section.content}
											onChange={(e) => updateSection(index, { content: e.target.value }, sections, setSections)}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
								</div>
							) : (
								<div className="space-y-2">
									<p className="text-sm text-gray-700">{section.content}</p>
								</div>
							)}
						</div>
					)}
				/>
			</div>
		</div>
	);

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
				<SortableList
					items={privacyPolicySections}
					onReorder={(newList) => setPrivacyPolicySections(newList)}
					getId={(item) => item._id || item.title || `Item-${Math.random()}`}
					renderItem={((section,parentIndex) => (
						<div key={parentIndex} className={`bg-white shadow rounded-lg p-6 border-l-4 ${section.visible ? 'border-green-400' : 'border-gray-300'}`}>
							<div className="flex justify-between items-start mb-4">
								<div className="flex items-center space-x-3">
									<h4 className="text-md font-medium text-gray-900">
										{section.title || 'New Section'}
									</h4>
									<button
										onClick={() => togglePrivacySectionVisibility(parentIndex)}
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
										onClick={() => deletePrivacySection(parentIndex)}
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
											onChange={(e) => updatePrivacySection(parentIndex, { title: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
									
									<div className="mb-4">
										<label className="block text-sm font-medium text-gray-700 mb-1">Section Icon</label>
										<div className="grid grid-cols-3 gap-3 p-2 bg-white border border-gray-300 rounded-md">
											{iconOptions.map((option) => (
												<button
													key={option.name}
													onClick={() => updatePrivacySection(parentIndex, { icon: option.name })}
													className={`flex items-center space-x-2 p-2 border rounded-md hover:border-indigo-500 ${
													section.icon === option.name ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200'
													}`}
												>
													{option.icon}
													<span className="text-xs text-gray-700">{option.name}</span>
												</button>
											))}
										</div>
									</div>

									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
										<textarea
											rows={6}
											value={section.content}
											onChange={(e) => updatePrivacySection(parentIndex, { content: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
										<input
											type="number"
											value={section.order}
											onChange={(e) => updatePrivacySection(parentIndex, { order: parseInt(e.target.value) })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
								</div>
							) : (
								<div className="space-y-2">
									<p className="text-sm text-gray-700">{section.content}</p>
								</div>
							)}

							{/* Subsections */}
							{section.subsections && section.subsections.length > 0 && (
								<div className="mt-6 pl-6 border-l-2 border-gray-200">
									<div className="flex justify-between items-center mb-4">
										<h5 className="text-sm font-medium text-gray-700">Subsections</h5>
										<button
											onClick={() => addPrivacySubsection(parentIndex)}
											className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-indigo-600 bg-indigo-100 hover:bg-indigo-200"
										>
											<Plus className="h-3 w-3 mr-1" />
											Add Subsection
										</button>
									</div>
									
									<div className="space-y-3">
										<SortableList
											items={section.subsections}
											onReorder={(newList) => updatePrivacySection(parentIndex, { subsections: newList })}
											getId={(item) => item._id || item.title || `Item-${Math.random()}`}
											renderItem={((subsection,subIndex) => (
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
																onClick={() => updatePrivacySubsection(parentIndex, subIndex, { visible: !subsection.visible })}
																className={`p-1 rounded ${subsection.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
															>
																{subsection.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
															</button>
														</div>
														<div className="flex space-x-1">
															<button
																onClick={() => setSubIsEditing(isSubEditing === subIndex ? null : subIndex)}
																className="text-indigo-600 hover:text-indigo-900"
															>
																<Edit3 className="h-3 w-3" />
															</button>
															<button
																onClick={() => deletePrivacySubsection(parentIndex, subIndex)}
																className="text-red-600 hover:text-red-900"
															>
																<Trash2 className="h-3 w-3" />
															</button>
														</div>
													</div>

													{isSubEditing === subIndex  ? (
														<div className="space-y-3">
															<div>
																<label className="block text-xs font-medium text-gray-700 mb-1">Subsection Title</label>
																<input
																	type="text"
																	value={subsection.title}
																	onChange={(e) => updatePrivacySubsection(parentIndex, subIndex, { title: e.target.value })}
																	className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
																/>
															</div>
															<div className="mb-4">
																<label className="block text-sm font-medium text-gray-700 mb-1">Subsection Icon</label>
																<div className="grid grid-cols-3 gap-3 p-2 bg-white border border-gray-300 rounded-md">
																	{iconOptions.map((option) => (
																		<button
																			key={option.name}
																			onClick={() => updatePrivacySubsection(parentIndex, subIndex, { icon: option.name })}
																			className={`flex items-center space-x-2 p-2 border rounded-md hover:border-indigo-500 ${
																				subsection.icon === option.name ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200'
																			}`}
																		>
																			{option.icon}
																			<span className="text-xs text-gray-700">{option.name}</span>
																		</button>
																	))}
																</div>
															</div>
															<div>
																<label className="block text-xs font-medium text-gray-700 mb-1">Content</label>
																<textarea
																	rows={3}
																	value={subsection.content}
																	onChange={(e) => updatePrivacySubsection(parentIndex, subIndex, { content: e.target.value })}
																	className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
																/>
															</div>
															<div>
																<label className="block text-xs font-medium text-gray-700 mb-1">Order</label>
																<input
																	type="number"
																	value={subsection.order}
																	onChange={(e) => updatePrivacySubsection(parentIndex, subIndex, { order: parseInt(e.target.value) })}
																	className="w-20 px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
																/>
															</div>
														</div>
													) : (
														<div className="space-y-1">
															<p className="text-xs text-gray-700">{subsection.content}</p>
														</div>
													)}
												</div>
											))}
										/>
									</div>
								</div>
							)}

							{/* Add Subsection Button for sections without subsections */}
							{(!section.subsections || section.subsections.length === 0) && (
								<div className="mt-4 pt-4 border-t border-gray-200">
									<button
										onClick={() => addPrivacySubsection(parentIndex)}
										className="inline-flex items-center px-3 py-1 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50"
									>
										<Plus className="h-3 w-3 mr-1" />
										Add Subsection
									</button>
								</div>
							)}
						</div>
					))}
				
				/>
			</div>
		</div>
	);

	// Cookie Policy handlers
	const addCookieCategory = () => {
		const newCat = {
			id: Date.now().toString(),
			name: '',
			icon: '',
			description: '',
			enabled: true,
			required: false,
			lastUpdated: new Date().toISOString().substring(0,10),
			cookies: []
		};
		setCookiePolicy({...cookiePolicy,categories:[...cookiePolicy.categories,newCat]});
		setIsEditing(cookiePolicy.categories.length + 1);
	};
	const updateCookieCategory = (index, updates) => {
		setCookiePolicy({...cookiePolicy,categories:cookiePolicy.categories.map((c,i)=> i===index ? {...c,...updates} : c)});
	};
	const deleteCookieCategory = (index) => {
		setCookiePolicy({...cookiePolicy,categories:cookiePolicy.categories.filter((_,i)=> i!==index)});
	};
	const toggleCookieCategoryEnabled = (index) => {
		setCookiePolicy({...cookiePolicy,categories:cookiePolicy.categories.map((c,i)=> i===index ? {...c,enabled:!c.enabled} : c)});
	};
	const addCookieToCategory = (catIndex) => {
		const newCookie = { id: `cookie-${Date.now()}`, name:'', purpose:'', duration:'', type:'', domain:'', dataCollected:[] };
		setCookiePolicy({...cookiePolicy,categories:cookiePolicy.categories.map((c,i)=> i===catIndex ? {...c,cookies:[...c.cookies,newCookie]}:c)});
	};
	const updateCookieInCategory = (catIndex, cookieIndex, updates) => {
		setCookiePolicy({...cookiePolicy,categories:cookiePolicy.categories.map((c,i)=> i===catIndex ? {...c,cookies:c.cookies.map((ck,ci)=> ci===cookieIndex ? {...ck,...updates}: ck)}:c)});
	};
	const deleteCookieInCategory = (catIndex, cookieIndex) => {
		setCookiePolicy({...cookiePolicy,categories:cookiePolicy.categories.map((c,i)=> i===catIndex ? {...c,cookies:c.cookies.filter((_,ci)=> ci!==cookieIndex)}:c)});
	};

	const renderCookiePolicy = () => (
		<div className="space-y-6">
			<div className="bg-gray-50 p-4 rounded-lg mb-6">
				<h4 className="text-md font-medium text-gray-900 mb-4">Cookie Policy Info</h4>
				<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-1">Version</label>
						<input type="text" value={cookiePolicy.version} onChange={(e)=> setCookiePolicy({...cookiePolicy,version:e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" />
					</div>
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-1">Effective Date</label>
						<input type="date" value={cookiePolicy.effectiveDate} onChange={(e)=> setCookiePolicy({...cookiePolicy,effectiveDate:e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" />
					</div>
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-1">Last Updated</label>
						<input type="date" value={cookiePolicy.lastUpdated} onChange={(e)=> setCookiePolicy({...cookiePolicy,lastUpdated:e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" />
					</div>
				</div>
				<div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-1">What Are Cookies</label>
						<textarea rows={3} value={cookiePolicy.generalInfo.whatAreCookies} onChange={(e)=> setCookiePolicy({...cookiePolicy,generalInfo:{...cookiePolicy.generalInfo,whatAreCookies:e.target.value}})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" />
					</div>
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-1">Why We Use Cookies</label>
						<textarea rows={3} value={cookiePolicy.generalInfo.whyWeUseCookies} onChange={(e)=> setCookiePolicy({...cookiePolicy,generalInfo:{...cookiePolicy.generalInfo,whyWeUseCookies:e.target.value}})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" />
					</div>
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-1">How To Control Cookies</label>
						<textarea rows={3} value={cookiePolicy.generalInfo.howToControlCookies} onChange={(e)=> setCookiePolicy({...cookiePolicy,generalInfo:{...cookiePolicy.generalInfo,howToControlCookies:e.target.value}})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" />
					</div>
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-1">Cookie Consent</label>
						<textarea rows={3} value={cookiePolicy.generalInfo.cookieConsent} onChange={(e)=> setCookiePolicy({...cookiePolicy,generalInfo:{...cookiePolicy.generalInfo,cookieConsent:e.target.value}})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" />
					</div>
				</div>
			</div>

			<div className="flex justify-between items-center">
				<h3 className="text-lg font-medium text-gray-900">Cookie Categories</h3>
				<button onClick={addCookieCategory} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
					<Plus className="h-4 w-4 mr-2" /> Add Category
				</button>
			</div>

			<div className="space-y-4">
				<SortableList
					items={cookiePolicy.categories}
					onReorder={(newList)=> setCookiePolicy({...cookiePolicy,categories:newList})}
					getId={(item)=> item._id || item.id || item.name || `Cat-${Math.random()}`}
					renderItem={(category,index)=>(
						<div key={index} className={`bg-white shadow rounded-lg p-6 border-l-4 ${category.enabled ? 'border-green-400':'border-gray-300'}`}>
							<div className="flex justify-between items-start mb-4">
								<div className="flex items-center space-x-3">
									<h4 className="text-md font-medium text-gray-900">{category.name || 'New Category'}</h4>
									<button onClick={()=> toggleCookieCategoryEnabled(index)} className={`p-1 rounded ${category.enabled ? 'text-green-600 hover:text-green-800':'text-gray-400 hover:text-gray-600'}`} title={category.enabled ? 'Disable category':'Enable category'}>
										{category.enabled ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
									</button>
									<span className={`px-2 py-1 text-xs font-medium rounded-full ${category.enabled ? 'bg-green-100 text-green-800':'bg-gray-100 text-gray-800'}`}>{category.enabled ? 'Enabled':'Disabled'}</span>
								</div>
								<div className="flex items-center space-x-2">
									<button onClick={()=> setIsEditing(`cookie-cat-${index}`)} className="p-1 hover:bg-gray-100 rounded">
										<Edit3 className="h-4 w-4" />
									</button>
									<button onClick={()=> deleteCookieCategory(index)} className="p-1 hover:bg-red-50 text-red-600 rounded">
										<Trash2 className="h-4 w-4" />
									</button>
								</div>
							</div>
							{isEditing === `cookie-cat-${index}` ? (
								<div className="space-y-4">
									<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
											<input type="text" value={category.name} onChange={(e)=> updateCookieCategory(index,{name:e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" />
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Icon</label>
											<select value={category.icon} onChange={(e)=> updateCookieCategory(index,{icon:e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
												<option value="">Select Icon</option>
												{iconOptions.map(o => <option key={o.name} value={o.name}>{o.name}</option>)}
											</select>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Required</label>
											<select value={category.required} onChange={(e)=> updateCookieCategory(index,{required:e.target.value === 'true'})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
												<option value="true">Yes</option>
												<option value="false">No</option>
											</select>
										</div>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
										<textarea rows={3} value={category.description} onChange={(e)=> updateCookieCategory(index,{description:e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" />
									</div>
									<div className="flex justify-between items-center mt-4">
										<h5 className="text-sm font-medium text-gray-900">Cookies</h5>
										<button onClick={()=> addCookieToCategory(index)} className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
											<Plus className="h-4 w-4 mr-1" /> Add Cookie
										</button>
									</div>
									<div className="space-y-3 mt-2">
										{category.cookies?.map((ck,ci)=>(
											<div key={ci} className="p-4 bg-gray-50 rounded-lg border relative">
												<button className="absolute top-2 right-2 text-red-500 hover:text-red-700" onClick={()=> deleteCookieInCategory(index,ci)}><Trash2 className="h-4 w-4" /></button>
												<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
													<div>
														<label className="block text-xs font-medium text-gray-700 mb-1">Name</label>
														<input type="text" value={ck.name} onChange={(e)=> updateCookieInCategory(index,ci,{name:e.target.value})} className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs" />
													</div>
													<div>
														<label className="block text-xs font-medium text-gray-700 mb-1">Purpose</label>
														<input type="text" value={ck.purpose} onChange={(e)=> updateCookieInCategory(index,ci,{purpose:e.target.value})} className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs" />
													</div>
													<div>
														<label className="block text-xs font-medium text-gray-700 mb-1">Duration</label>
														<input type="text" value={ck.duration} onChange={(e)=> updateCookieInCategory(index,ci,{duration:e.target.value})} className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs" />
													</div>
													<div>
														<label className="block text-xs font-medium text-gray-700 mb-1">Type</label>
														<input type="text" value={ck.type} onChange={(e)=> updateCookieInCategory(index,ci,{type:e.target.value})} className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs" />
													</div>
													<div>
														<label className="block text-xs font-medium text-gray-700 mb-1">Domain</label>
														<input type="text" value={ck.domain} onChange={(e)=> updateCookieInCategory(index,ci,{domain:e.target.value})} className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs" />
													</div>
													<div className="md:col-span-3">
														<label className="block text-xs font-medium text-gray-700 mb-1">Data Collected (comma separated)</label>
														<input type="text" value={ck.dataCollected?.join(', ')} onChange={(e)=> updateCookieInCategory(index,ci,{dataCollected:e.target.value.split(',').map(v=> v.trim()).filter(Boolean)})} className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs" />
													</div>
												</div>
											</div>
										))}
									</div>
								</div>
							) : (
								<div className="space-y-2">
									<p className="text-sm text-gray-700 flex items-center gap-2">
										{iconOptions.find(i=> i.name === category.icon)?.icon}
										<span>{category.description}</span>
									</p>
									<div className="text-xs text-gray-500">Cookies: {category.cookies?.length || 0}</div>
								</div>
							)}
						</div>
					)}
				/>
			</div>
		</div>
	);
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
				<SortableList
					items={termsSections}
					onReorder={(newList) => setTermsSections(newList)}
					getId={(item) => item._id || item.title || `Item-${Math.random()}`}
					renderItem={((section,parentIndex) => (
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
									<div className="mb-4">
										<label className="block text-sm font-medium text-gray-700 mb-1">Section Icon</label>
										<div className="grid grid-cols-3 gap-3 p-2 bg-white border border-gray-300 rounded-md">
											{iconOptions.map((option) => (
												<button
													key={option.name}
													onClick={() => updateTermsSection(parentIndex, { icon: option.name })}
													className={`flex items-center space-x-2 p-2 border rounded-md hover:border-indigo-500 ${
														section.icon === option.name ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200'
													}`}
												>
													{option.icon}
													<span className="text-xs text-gray-700">{option.name}</span>
												</button>
											))}
										</div>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Section Icon</label>
										<input
											type="text"
											value={section.icon}
											onChange={(e) => updateTermsSection(parentIndex, { icon: e.target.value })}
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
									<div className="text-xs text-gray-500">Icon: {section.icon}</div>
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
										<SortableList
											items={section.subsections}
											getId={(item) => item._id || item.title || `Item-${Math.random()}`}
											onReorder={(newList) => updateTermsSection(parentIndex, { subsections: newList })}
											renderItem={((subsection,subIndex) => (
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
																onClick={() => setSubIsEditing(isSubEditing === subIndex ? null : subIndex)}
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

													{isSubEditing === subIndex ? (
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
															<div className="mb-4">
																<label className="block text-sm font-medium text-gray-700 mb-1">Subsection Icon</label>
																<div className="grid grid-cols-3 gap-3 p-2 bg-white border border-gray-300 rounded-md">
																	{iconOptions.map((option) => (
																		<button
																			key={option.name}
																			onClick={() => updateTermsSubsection(parentIndex, subIndex, { icon: option.name })}
																			className={`flex items-center space-x-2 p-2 border rounded-md hover:border-indigo-500 ${
																				subsection.icon === option.name ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200'
																			}`}
																		>
																			{option.icon}
																			<span className="text-xs text-gray-700">{option.name}</span>
																		</button>
																	))}
																</div>
															</div>
															<div>
																<label className="block text-xs font-medium text-gray-700 mb-1">Subsection Icon</label>
																<input
																	type="text"
																	disabled
																	value={subsection.icon}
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
														</div>
													) : (
														<div className="space-y-1">
															<p className="text-xs text-gray-700">{subsection.content}</p>
															<p className="text-lg text-gray-600">{subsection.icon}</p>
														</div>
													)}
												</div>
											))}
										/>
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
				/>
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
			{/* FAQ Categories */}
			<div
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ delay: 0.1 }}
				className="rounded-xl p-6 border"
			>
				<h2 className="text-xl font-semibold text-white mb-6">FAQ Categories</h2>
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
					{faqCategories && faqCategories.length > 0 && faqCategories.map((category, index) => {
						const Icon = iconOptions.find(icon => icon.name === category.icon)?.icon;
						return (
							<div
								key={index}
								initial={{ opacity: 0, scale: 0.9 }}
								animate={{ opacity: 1, scale: 1 }}
								transition={{ delay: index * 0.1 }}
								className="flex items-center justify-between p-4 bg-gray-300 rounded-lg"
							>
								<div className="flex items-center space-x-3">
									{Icon}									
									<span className="text-gray-600 font-medium">{category.name}</span>
								</div>
								<span className={`px-2 py-1 rounded-full text-xs font-medium bg-gray-300/10 text-${category.color} border border-${category.color}/30`}>
									{faqs.filter(faq => faq.category === category.name && faq.enabled).length}
								</span>
							</div>
						)
					})}
				</div>
			</div>

			<div className="space-y-4">
				<SortableList
					items={faqs}
					onReorder={(newList) => setFaqs(newList)}
					getId={(item) => item._id || item.question || `Item-${Math.random()}`}
					renderItem={((faq,index) => (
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
				
				/>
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
										onClick={() => (toggleTeamMemberVisibility(index),toggleTeamMemberVisible(member._id))}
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
										onClick={() => (deleteTeamMember(index),removeTeamMember(member._id))}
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
										<label className="block text-sm font-medium text-gray-700 mb-1">Upload Image</label>
										<select
											className="w-full px-3 mb-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
											value={member.image}
											onChange={(e)=> updateTeamMember(index, { image: e.target.value })}
										>
											<option value="">Select an image</option>
											{
												medias?.map((item,index)=>(
													<option key={index} value={item.url}>{item.name}</option>
												))
											}
										</select>
										{
											member.image && (
												<img src={member.image} alt={member.name} className="w-max h-min object-cover mb-6" />
											)
										}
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
									<div>
										<button
											onClick={()=> handleSaveTeamMembersSettings(index)}
											className='w-full px-3 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500'
										>
											Save
										</button>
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

	const renderContactForm = () => (
		<div className="space-y-6">
			{renderPageMeta(contactFormMeta, setContactFormMeta)}
			
			<div className="flex justify-between items-center">
				<h3 className="text-lg font-medium text-gray-900">Contact Form Info</h3>
				<button
					onClick={addContactFormInfo}
					className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
				>
					<Plus className="h-4 w-4 mr-2" />
					Add Info
				</button>
			</div>

			<div className="space-y-4">
				{contactFormMeta.contactInfo && contactFormMeta.contactInfo.length > 0 && (
						<SortableList
							items={contactFormMeta.contactInfo}
							onReorder={(newList)=> setContactFormMeta({...contactFormMeta, contactInfo: newList})}
							getId={(item) => item._id || item.label || `item-${Math.random()}`}
							renderItem={((field,index) => (
							<div key={index} className={`bg-white shadow rounded-lg p-6 border-l-4 ${field.visible ? 'border-green-400' : 'border-gray-300'}`}>
								<div className="flex justify-between items-start mb-4">
									<div className="flex items-center space-x-3">
										<h4 className="text-md font-medium text-gray-900">
											{field.label || 'New Info'}
										</h4>
										<button
											onClick={() => toggleContactFormInfoVisibility(index)}
											className={`p-1 rounded ${field.visible ? 'text-green-600 hover:text-green-800' : 'text-gray-400 hover:text-gray-600'}`}
											title={field.visible ? 'Hide field' : 'Show field'}
										>
											{field.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
										</button>
										<span className={`px-2 py-1 text-xs font-medium rounded-full ${field.visible ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
											{field.visible ? 'Visible' : 'Hidden'}
										</span>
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
											onClick={() => deleteContactFormInfo(index)}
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
												value={field.icon}
												onChange={(e) => updateContactFormInfo(index, { icon: e.target.value })}
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
												placeholder="fieldName (no spaces)"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Label</label>
											<input
												type="text"
												value={field.label}
												onChange={(e) => updateContactFormInfo(index, { label: e.target.value })}
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
												placeholder="Field Label"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Field Type</label>
											<select
												value={field.type}
												onChange={(e) => updateContactFormInfo(index, { type: e.target.value})}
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
											<label className="block text-sm font-medium text-gray-700 mb-1">Link</label>
											<input
												type="text"
												value={field.link}
												onChange={(e) => updateContactFormInfo(index, { link: e.target.value })}
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
											<textarea
												rows={4}
												value={field.description || ''}
												onChange={(e) => updateContactFormInfo(index, { description: e.target.value.split('\n').filter(o => o.trim()) })}
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
												placeholder="Description"
											/>
										</div>
									</div>
								) : (
									<div className="space-y-2">
										<div className="flex items-center space-x-4 text-sm text-gray-600">
											<span><strong>Label:</strong> {field.label}</span>
											<span><strong>Type:</strong> {field.type}</span>
											<span><strong>Value:</strong> {field.value}</span>
											<span><strong>Icon:</strong> {field.icon}</span>
											<span><strong>Description:</strong> {field.description}</span>
										</div>
									</div>
								)}
							</div>
						))}
						/>
					)
				}
			</div>
		</div>
	);
	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-semibold text-gray-900">Website Pages Management</h1>
				<div className="flex space-x-3">
					<button 
						onClick={handleSaveLegalSettings}
						className="inline-flex gap-2 items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
					>
						{
							isLoading && <Spinner className='w-5 h-5 mr-2' />
						}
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
					{activeTab === 'cookie-policy' && renderCookiePolicy()}
					{activeTab === 'terms-conditions' && renderTermsConditions()}
					{activeTab === 'faqs' && renderFAQs()}
					{activeTab === 'about' && renderAboutUs()}
					{activeTab === 'contact-form' && renderContactForm()}
				</div>
			</div>
		</div>
	);
};