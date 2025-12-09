import React, { useEffect, useState, lazy, Suspense } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import * as LucidIcon from 'lucide-react'; 
import { useSearchParams } from 'react-router-dom'; // <-- add this
import { fetchLegalSettings, removeTeamMemberById, updateAboutUsTeamMember, updateLegalSettingContent, updateTeamMemberVisiblity } from '../store-slice/legal-slice';
import { SortableList } from '../components/helpers/SortableList';
import Spinner from '../components/helpers/Spinner';
import { fetchFullMedia } from '../store-slice/media-slice';
import logger from '../utils/logger.utils';
const PrivacyPolicyTab = lazy(() => import('../components/website-tabs/PrivacyPolicyTab'));
const TermsConditionsTab = lazy(() => import('../components/website-tabs/TermsConditionsTab'));
const FaqsTab = lazy(() => import('../components/website-tabs/FaqsTab'));
const AboutUsTab = lazy(() => import('../components/website-tabs/AboutUsTab'));
const ContactFormTab = lazy(() => import('../components/website-tabs/ContactFormTab'));
const CookiePolicyTab = lazy(() => import('../components/website-tabs/CookiePolicyTab'));
const SeoSettingsTab = lazy(() => import('../components/website-tabs/SeoSettingsTab'));

const iconOptions = [
  'Database', 'Settings', 'Share2', 'ShieldCheck', 'Clock', 'CheckCircle', 'FileText',
  'Scale', 'Shield', 'AlertTriangle', 'Handshake', 'UserCheck', 'FolderOpen', 'Ban',
  'ShieldX', 'HelpCircle', 'FolderUp', 'Bell', 'UserCircle', 'CreditCard', 'Mail', 'Twitter'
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

    // Use URL query param "tab" for active tab
    const [searchParams, setSearchParams] = useSearchParams();
    const defaultTab = 'privacy-policy';
    const currentTabParam = searchParams.get('tab') || defaultTab;

    const [activeTab, setActiveTab] = useState(currentTabParam); // init from URL

    useEffect(() => {
        setActiveTab(currentTabParam); // keep in sync on back/forward or external changes
    }, [currentTabParam]);

    const onTabChange = (tabId) => {
        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            next.set('tab', tabId);
            return next;
        });
        setIsEditing(null);
        setSubIsEditing(null);
        setActiveTab(tabId);
    };

	useEffect(()=>{
		dispatch(fetchFullMedia({ page: 1, limit:100}));
	},[])

	// const [activeTab, setActiveTab] = useState('privacy-policy');
	const [isEditing, setIsEditing] = useState(null);
	const [isSubEditing, setSubIsEditing] = useState(null);

	// Privacy Policy Sections
	const [privacyPolicyMeta, setPrivacyPolicyMeta] = useState(null);

	const [privacyPolicySections, setPrivacyPolicySections] = useState([]);

	// Terms and Conditions Sections
	const [termsMeta, setTermsMeta] = useState(null);

	const [termsSections, setTermsSections] = useState([]);


	// FAQs
	const [faqsMeta, setFaqsMeta] = useState({});

	const [faqCategories, setFaqCategories] = useState([
		{ name: 'General', icon: 'HelpCircle' },
		{ name: 'File Sharing', icon: 'FolderUp' },
		{ name: 'Security', icon: 'ShieldCheck' },
		{ name: 'Notifications', icon: 'Bell' },
		{ name: 'Account', icon: 'UserCircle' },
		{ name: 'Billing', icon: 'CreditCard' },
	]);

	const [faqs, setFaqs] = useState([]);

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

	// SEO Settings
	const [seoSettings, setSeoSettings] = useState({
		UploadPageSeo: { title: '', description: '', keywords: '', cannonical: '' },
		SharePageSeo: { title: '', description: '', keywords: '', cannonical: '' },
		FolderUploadPageSeo: { title: '', description: '', keywords: '', cannonical: '' },
		RealTimeSharePageSeo: { title: '', description: '', keywords: '', cannonical: '' },
		BlogPageSeo: { title: '', description: '', keywords: '', cannonical: '' },
		CookieSeo: { title: '', description: '', keywords: '', cannonical: '' },
		AboutPageSeo: { title: '', description: '', keywords: '', cannonical: '' },
	});


	const tabs = [
		{ id: 'privacy-policy', name: 'Privacy Policy', icon: LucidIcon['Shield'] },
		{ id: 'terms-conditions', name: 'Terms & Conditions', icon: LucidIcon['FileText'] },
		{ id: 'faqs', name: 'FAQs', icon: LucidIcon['HelpCircle'] },
		{ id: 'about', name: 'About Us', icon: LucidIcon['Users'] },
		{ id: 'contact-form', name: 'Contact Form', icon: LucidIcon['Phone'] },
		{ id: 'cookie-policy', name: 'Cookie Policy', icon: LucidIcon['ShieldCheck'] },
		{ id: 'seo-settings', name: 'SEO Settings', icon: LucidIcon['Globe'] }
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
			seoSettings,
		}))
	}
	const handleSaveTeamMembersSettings = async(index)=>{
		const teamMember = teamMembers[index];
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
			setSeoSettings({...LegalSettings?.seo});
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
					effectiveDate: LegalSettings.cookiePolicy.effectiveDate ? LegalSettings.cookiePolicy.effectiveDate?.substring(0,10) : prev.effectiveDate,
					lastUpdated: LegalSettings.cookiePolicy.lastUpdated ? LegalSettings.cookiePolicy.lastUpdated?.substring(0,10) : prev.lastUpdated,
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
						value={meta?.lastUpdated?.substring(0, 10) || ''}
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
						<LucidIcon.Save className="h-4 w-4 mr-2" />
						Publish Changes
					</button>
				</div>
			</div>

			{/* Tab Navigation */}
			<div className="bg-white shadow rounded-lg">
				<div className="border-b border-gray-200 max-w-[100%] overflow-x-auto">
					<nav className="-mb-px flex space-x-8 px-6" aria-label="Tabs">
						{tabs.map((tab) => {
							const Icon = tab.icon;
							const isActive = activeTab === tab.id;
							return (
								<button
									key={tab.id}
									onClick={() => onTabChange(tab.id)} // <-- update URL query
									className={`${isActive ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
								>
									<Icon className="h-4 w-4 mr-2" />
									{tab.name}
								</button>
							);
						})}
					</nav>
				</div>

				<div className="p-6">
					<Suspense fallback={<div className="text-center py-10"><Spinner className="w-8 h-8 mx-auto" /></div>}>
						{activeTab === 'privacy-policy' && (
							<PrivacyPolicyTab
								privacyPolicyMeta={privacyPolicyMeta}
								setPrivacyPolicyMeta={setPrivacyPolicyMeta}
								privacyPolicySections={privacyPolicySections}
								setPrivacyPolicySections={setPrivacyPolicySections}
								iconOptions={iconOptions}
								isEditing={isEditing}
								setIsEditing={setIsEditing}
								isSubEditing={isSubEditing}
								setSubIsEditing={setSubIsEditing}
								renderPageMeta={renderPageMeta}
								updatePrivacySection={updatePrivacySection}
								togglePrivacySectionVisibility={togglePrivacySectionVisibility}
								deletePrivacySection={deletePrivacySection}
								addPrivacySubsection={addPrivacySubsection}
								updatePrivacySubsection={updatePrivacySubsection}
								deletePrivacySubsection={deletePrivacySubsection}
							/>
						)}
						{activeTab === 'terms-conditions' && (
							<TermsConditionsTab
								termsMeta={termsMeta}
								setTermsMeta={setTermsMeta}
								termsSections={termsSections}
								setTermsSections={setTermsSections}
								iconOptions={iconOptions}
								isEditing={isEditing}
								setIsEditing={setIsEditing}
								isSubEditing={isSubEditing}
								setSubIsEditing={setSubIsEditing}
								renderPageMeta={renderPageMeta}
								updateTermsSection={updateTermsSection}
								toggleTermsSectionVisibility={toggleTermsSectionVisibility}
								deleteTermsSection={deleteTermsSection}
								addTermsSubsection={addTermsSubsection}
								updateTermsSubsection={updateTermsSubsection}
								deleteTermsSubsection={deleteTermsSubsection}
							/>
						)}
						{activeTab === 'faqs' && (
							<FaqsTab
								faqsMeta={faqsMeta}
								setFaqsMeta={setFaqsMeta}
								faqs={faqs}
								setFaqs={setFaqs}
							 faqCategories={faqCategories}
							 setFaqCategories={setFaqCategories}
								isEditing={isEditing}
								setIsEditing={setIsEditing}
								renderPageMeta={renderPageMeta}
								addFAQ={addFAQ}
								updateFAQ={updateFAQ}
								deleteFAQ={deleteFAQ}
								toggleFAQVisibility={toggleFAQVisibility}
							/>
						)}
						{activeTab === 'about' && (
							<AboutUsTab
								aboutMeta={aboutMeta}
								setAboutMeta={setAboutMeta}
								renderPageMeta={renderPageMeta}
								aboutSections={aboutSections}
								setAboutSections={setAboutSections}
								isEditing={isEditing}
								setIsEditing={setIsEditing}
								teamMembers={teamMembers}
								setTeamMembers={setTeamMembers}
								medias={medias}
								addTeamMember={addTeamMember}
								updateTeamMember={updateTeamMember}
								deleteTeamMember={deleteTeamMember}
								toggleTeamMemberVisibility={toggleTeamMemberVisibility}
								handleSaveTeamMembersSettings={handleSaveTeamMembersSettings}
								toggleTeamMemberVisible={toggleTeamMemberVisible}
							/>
						)}
						{activeTab === 'contact-form' && (
							<ContactFormTab
								contactFormMeta={contactFormMeta}
								setContactFormMeta={setContactFormMeta}
								iconOptions={iconOptions}
								isEditing={isEditing}
								setIsEditing={setIsEditing}
								renderPageMeta={renderPageMeta}
								addContactFormInfo={addContactFormInfo}
								updateContactFormInfo={updateContactFormInfo}
								deleteContactFormInfo={deleteContactFormInfo}
								toggleContactFormInfoVisibility={toggleContactFormInfoVisibility}
							/>
						)}
						{activeTab === 'cookie-policy' && (
							<CookiePolicyTab
								cookiePolicy={cookiePolicy}
								setCookiePolicy={setCookiePolicy}
								iconOptions={iconOptions}
								isEditing={isEditing}
								setIsEditing={setIsEditing}
								addCookieCategory={addCookieCategory}
								updateCookieCategory={updateCookieCategory}
								deleteCookieCategory={deleteCookieCategory}
								toggleCookieCategoryEnabled={toggleCookieCategoryEnabled}
								addCookieToCategory={addCookieToCategory}
								updateCookieInCategory={updateCookieInCategory}
								deleteCookieInCategory={deleteCookieInCategory}
							/>
						)}
						{activeTab === 'seo-settings' && (
							<SeoSettingsTab
								seoSettings={seoSettings}
								setSeoSettings={setSeoSettings}
							/>
						)}
					</Suspense>
				</div>
			</div>
		</div>
	);
};