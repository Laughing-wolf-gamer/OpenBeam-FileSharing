import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Save, Plus, Trash2, Edit3, Eye, FileText, HelpCircle, Shield, Phone } from 'lucide-react';
import { fetchLegalSettings, updateLegalSettingContent } from '../store-slice/legal-slice';
import { SortableList } from '../components/helpers/SortableList';

export const LegalContent = () => {
    const{
        LegalSettings
    } = useSelector(state => state.legalSetting)
    const dispatch = useDispatch();
    const [activeTab, setActiveTab] = useState('contact');
    const [isEditing, setIsEditing] = useState(null);

    // Contact Us Information
    const [contactInfo, setContactInfo] = useState([
        {
            type: 'email',
            label: 'General Support',
            value: 'support@fileshare.com',
            icon: 'Mail'
        },
        {
            type: 'email',
            label: 'Sales Inquiries',
            value: 'sales@fileshare.com',
            icon: 'DollarSign'
        },
        {
            type: 'phone',
            label: 'Phone Support',
            value: '+1 (555) 123-4567',
            icon: 'Phone'
        },
        {
            type: 'address',
            label: 'Office Address',
            value: '123 Business Ave, Suite 100\nSan Francisco, CA 94105\nUnited States',
            icon: 'MapPin'
        },
        {
            type: 'hours',
            label: 'Business Hours',
            value: 'Monday - Friday: 9:00 AM - 6:00 PM PST\nSaturday: 10:00 AM - 4:00 PM PST\nSunday: Closed',
            icon: 'Clock'
        }
    ]);

    // FAQs
    const [faqs, setFaqs] = useState([
        {
            id: '1',
            question: 'What is the maximum file size I can share?',
            answer: 'You can share files up to 5GB in size. For larger files, please contact our support team for enterprise solutions.',
            category: 'File Sharing',
            order: 1
        },
        {
            id: '2',
            question: 'How long do shared files remain available?',
            answer: 'By default, shared files expire after 7 days. You can customize the expiration date when sharing, with options ranging from 1 hour to 30 days.',
            category: 'File Sharing',
            order: 2
        },
        {
            id: '3',
            question: 'Can I password protect my shared files?',
            answer: 'Yes! You can add password protection to any shared file for an extra layer of security. The password can be sent separately to recipients.',
            category: 'Security',
            order: 3
        },
        {
            id: '4',
            question: 'How do I know when someone downloads my file?',
            answer: 'You will receive email notifications whenever someone downloads your shared file, including timestamp and recipient information.',
            category: 'Tracking',
            order: 4
        },
        {
        id: '5',
        question: 'Is my data encrypted?',
        answer: 'Yes, all files are encrypted both in transit and at rest using military-grade AES-256 encryption to ensure maximum security.',
        category: 'Security',
        order: 5
        },
        {
        id: '6',
        question: 'Can I share files with multiple people at once?',
        answer: 'Absolutely! You can enter multiple email addresses when sharing a file, and each recipient will receive their own secure download link.',
        category: 'File Sharing',
        order: 6
        }
    ]);

    // Terms & Conditions
    const [termsConditions, setTermsConditions] = useState([
        {
            id: '1',
            title: 'Acceptance of Terms',
            content: 'By accessing and using this file sharing service, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service.',
            lastUpdated: '2025-01-15',
            order: 1
        },
        {
            id: '2',
            title: 'Use License',
            content: 'Permission is granted to temporarily use this service for personal and commercial file sharing purposes. This license shall automatically terminate if you violate any of these restrictions and may be terminated by us at any time.',
            lastUpdated: '2025-01-15',
            order: 2
        },
        {
            id: '3',
            title: 'User Responsibilities',
            content: 'Users are responsible for the content they upload and share. You must not upload files that contain viruses, malware, or violate intellectual property rights. You agree to use the service in compliance with all applicable laws.',
            lastUpdated: '2025-01-15',
            order: 3
        },
        {
            id: '4',
            title: 'File Storage and Retention',
            content: 'Files are stored securely on our servers for the duration specified during upload. After expiration, files are permanently deleted from our systems. We recommend keeping local backups of important files.',
            lastUpdated: '2025-01-15',
            order: 4
        },
        {
            id: '5',
            title: 'Service Availability',
            content: 'While we strive for 99.9% uptime, we do not guarantee uninterrupted service. Scheduled maintenance will be announced in advance when possible.',
            lastUpdated: '2025-01-15',
            order: 5
        },
        {
            id: '6',
            title: 'Limitation of Liability',
            content: 'In no event shall our company be liable for any damages including, without limitation, indirect or consequential damages, or any damages whatsoever arising from use or loss of use, data, or profits.',
            lastUpdated: '2025-01-15',
            order: 6
        }
    ]);

    // Privacy Policy
    const [privacyPolicy, setPrivacyPolicy] = useState([
        {
            id: '1',
            title: 'Information We Collect',
            content: 'We collect information you provide directly to us, such as when you create an account, upload files, or contact us for support. This includes your email address, name, and the files you choose to share.',
            lastUpdated: '2025-01-15',
            order: 1
        },
        {
            id: '2',
            title: 'How We Use Your Information',
            content: 'We use the information we collect to provide, maintain, and improve our services, process transactions, send notifications about your file sharing activity, and communicate with you about our services.',
            lastUpdated: '2025-01-15',
            order: 2
        },
        {
            id: '3',
            title: 'Information Sharing',
            content: 'We do not sell, trade, or otherwise transfer your personal information to third parties. We may share information in response to legal requests or to protect our rights and the safety of others.',
            lastUpdated: '2025-01-15',
            order: 3
        },
        {
            id: '4',
            title: 'Data Security',
            content: 'We implement appropriate security measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. All data is encrypted using industry-standard protocols.',
            lastUpdated: '2025-01-15',
            order: 4
        },
        {
            id: '5',
            title: 'Data Retention',
            content: 'We retain your personal information for as long as necessary to provide our services and comply with legal obligations. Files are automatically deleted after their expiration date.',
            lastUpdated: '2025-01-15',
            order: 5
        },
        {
            id: '6',
            title: 'Your Rights',
            content: 'You have the right to access, update, or delete your personal information. You may also opt out of certain communications from us. Contact us to exercise these rights.',
            lastUpdated: '2025-01-15',
            order: 6
        },
        {
            id: '7',
            title: 'Cookies and Tracking',
            content: 'We use cookies and similar technologies to enhance your experience, analyze usage patterns, and improve our services. You can control cookie settings through your browser.',
            lastUpdated: '2025-01-15',
            order: 7
        },
        {
            id: '8',
            title: 'Changes to Privacy Policy',
            content: 'We may update this privacy policy from time to time. We will notify you of any changes by posting the new policy on this page and updating the "last updated" date.',
            lastUpdated: '2025-01-15',
            order: 8
        }
    ]);

    const tabs = [
        { id: 'contact', name: 'Contact Us', icon: Phone },
        { id: 'faqs', name: 'FAQs', icon: HelpCircle },
        { id: 'terms', name: 'Terms & Conditions', icon: FileText },
        { id: 'privacy', name: 'Privacy Policy', icon: Shield }
    ];

    // Contact Info Functions
    const addContactInfo = () => {
        const newContact = {
            type: 'email',
            label: '',
            value: '',
            icon: 'Mail'
        };
        setContactInfo([...contactInfo, newContact]);
        setIsEditing(contactInfo.length + 1);
    };

    const updateContactInfo = (index, updates) => {
        setContactInfo(contactInfo.map((c,i) => i === index ? { ...c, ...updates } : c));
    };

    const deleteContactInfo = (index) => {
        setContactInfo(contactInfo.filter((_,i) => i !== index));
    };

    // FAQ Functions
    const addFAQ = () => {
        const newFAQ = {
            question: '',
            answer: '',
            category: 'General',
            order: faqs.length + 1
        };
        setFaqs([...faqs, newFAQ]);
        setIsEditing(faqs.length + 1);
    };

    const updateFAQ = (index, updates) => {
        setFaqs(faqs.map((f,i) => i === index ? { ...f, ...updates } : f));
    };

    const deleteFAQ = (index) => {
        setFaqs(faqs.filter((_,i) => i !== index));
    };

    // Terms Functions
    const addTermsSection = () => {
        const newSection = {
            title: '',
            content: '',
            lastUpdated: new Date().toISOString().split('T')[0],
            order: termsConditions.length + 1
        };
        setTermsConditions([...termsConditions, newSection]);
        setIsEditing(termsConditions.length + 1);
    };

    const updateTermsSection = (index, updates) => {
        setTermsConditions(termsConditions.map((t,i) => i === index ? { ...t, ...updates } : t));
    };

    const deleteTermsSection = (index) => {
        setTermsConditions(termsConditions.filter((_,i) => i !== index));
    };

    // Privacy Functions
    const addPrivacySection = () => {
        const newSection = {
            title: '',
            content: '',
            lastUpdated: new Date().toISOString().split('T')[0],
            order: privacyPolicy.length + 1
        };
        setPrivacyPolicy([...privacyPolicy, newSection]);
        setIsEditing(privacyPolicy.length + 1);
    };

    const updatePrivacySection = (index, updates) => {
        setPrivacyPolicy(privacyPolicy.map((p,i) => i === index ? { ...p, ...updates } : p));
    };

    const deletePrivacySection = (index) => {
        setPrivacyPolicy(privacyPolicy.filter((_,i) => i !== index));
    };
    const handleSaveSettings = async()=>{
        const data = {
            contactUsInfo:contactInfo,
            faqs:faqs,
            termsConditions:termsConditions,
            privacyPolicy:privacyPolicy
        }
        dispatch(updateLegalSettingContent(data));
        
    }
    useEffect(()=>{
        if(LegalSettings){
            setContactInfo(LegalSettings?.contactUsInfo);
            setFaqs(LegalSettings?.faqs);
            setTermsConditions(LegalSettings?.termsConditions);
            setPrivacyPolicy(LegalSettings?.privacyPolicy);
        }
    },[LegalSettings])
    useEffect(()=>{
        dispatch(fetchLegalSettings());
    },[])
    console.log("Editing : ",isEditing);
    const renderContactUs = () => (
        <div className="space-y-6">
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
                <SortableList
                    items={contactInfo}
                    onReorder={(newItems)=> setContactInfo(newItems)}
                    getId={(item) => item._id || item.name || `item-${Math.random()}`}
                    renderItem={(contact,index)=>{
                        console.log("INdex",index);
                        return (
                            <div className="bg-white shadow rounded-lg p-6">
                                <div className="flex justify-between items-start mb-4">
                                    <h4 className="text-md font-medium text-gray-900">
                                        {contact.label || 'New Contact Info'}
                                    </h4>
                                    <div className="flex space-x-2">
                                        <button
                                            onClick={() => {
                                                console.log("clicked edit",index);
                                                setIsEditing(isEditing === index ? null : index)
                                            }}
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
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Value</label>
                                            <textarea
                                                rows={3}
                                                value={contact.value}
                                                onChange={(e) => updateContactInfo(index, { value: e.target.value })}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Icon Name</label>
                                            <input
                                                type="text"
                                                value={contact.icon}
                                                onChange={(e) => updateContactInfo(index, { icon: e.target.value })}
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
                        )
                    }}
                />
            </div>
        </div>
    );

    const renderFAQs = () => (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium text-gray-900">Frequently Asked Questions</h3>
                <button
                    onClick={addFAQ}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
                    <Plus className="h-4 w-4 mr-2" />
                    Add FAQ
                </button>
            </div>

            <div className="space-y-4">
                <SortableList
                    items={faqs}
                    onReorder={(newList) => setFaqs(newList)}
                    getId={(item) => item._id || item.name || `item-${Math.random()}`} // ensure unique
                    renderItem={(faq, index) => (
                        <div key={index} className="bg-white shadow rounded-lg p-6">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex-1">
                                    <h4 className="text-md font-medium text-gray-900">
                                        {faq.question || 'New FAQ'}
                                    </h4>
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 mt-2">
                                        {faq.category}
                                    </span>
                                </div>
                                <div className="flex space-x-2 ml-4">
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
                                                <option value="Tracking">Tracking</option>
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
                    
                    )}
                />
            </div>
        </div>
    );

    const renderLegalSection = (sections, updateFunction, deleteFunction, addFunction, title,handleSetLegalSection) => (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium text-gray-900">{title}</h3>
                <button
                    onClick={addFunction}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Section
                </button>
            </div>

            <div className="space-y-4">
                <SortableList
                    items={sections}
                    onReorder={(newList) => handleSetLegalSection(newList)}
                    getId={(item) => item._id || item.name || `item-${Math.random()}`}
                    renderItem={(section,index)=>(
                        <div key={index} className="bg-white shadow rounded-lg p-6">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex-1">
                                    <h4 className="text-md font-medium text-gray-900">
                                        {section.title || 'New Section'}
                                    </h4>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Last updated: {section.lastUpdated}
                                    </p>
                                </div>
                                <div className="flex space-x-2 ml-4">
                                    <button
                                        onClick={() => setIsEditing(isEditing === index ? null : index)}
                                        className="text-indigo-600 hover:text-indigo-900"
                                    >
                                    <Edit3 className="h-4 w-4" />
                                    </button>
                                    <button
                                        onClick={() => deleteFunction(index)}
                                        className="text-red-600 hover:text-red-900"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>

                            {isEditing === section.id ? (
                            <div className="space-y-4">
                                <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Section Title</label>
                                <input
                                    type="text"
                                    value={section.title}
                                    onChange={(e) => updateFunction(section.id, { title: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                                </div>
                                <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
                                <textarea
                                    rows={6}
                                    value={section.content}
                                    onChange={(e) => updateFunction(section.id, { content: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
                                    <input
                                    type="number"
                                    value={section.order}
                                    onChange={(e) => updateFunction(section.id, { order: parseInt(e.target.value) })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Last Updated</label>
                                    <input
                                    type="date"
                                    value={section.lastUpdated}
                                    onChange={(e) => updateFunction(section.id, { lastUpdated: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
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

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold text-gray-900">Legal & Support Content</h1>
                <div className="flex space-x-3">
                    <button className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
                        <Eye className="h-4 w-4 mr-2" />
                        Preview
                    </button>
                    <button
                        onClick={handleSaveSettings} 
                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
                        <Save className="h-4 w-4 mr-2" />
                        Save All Changes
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
                    {activeTab === 'contact' && renderContactUs()}
                    {activeTab === 'faqs' && renderFAQs()}
                    {activeTab === 'terms' && renderLegalSection(
                        termsConditions,
                        updateTermsSection,
                        deleteTermsSection,
                        addTermsSection,
                        'Terms & Conditions Sections',
                        (newValue)=> setTermsConditions(newValue)
                    )}
                    {activeTab === 'privacy' && renderLegalSection(
                        privacyPolicy,
                        updatePrivacySection,
                        deletePrivacySection,
                        addPrivacySection,
                        'Privacy Policy Sections',
                        (newValue)=> setPrivacyPolicy(newValue)
                    )}
                </div>
            </div>
        </div>
    );
};