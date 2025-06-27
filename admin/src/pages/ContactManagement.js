import React, { useEffect, useState } from 'react';
import { Save, Plus, Trash2, Edit3, Eye, EyeOff, MessageSquare, Settings, Inbox } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchContactFormSubmission, updateContactUsForm, updateSubmission } from '../store-slice/contact-management-slice';
import { SortableList } from '../components/helpers/SortableList';

export const ContactManagement = () => {
    const [activeTab, setActiveTab] = useState('form-builder');
    const [isEditing, setIsEditing] = useState(null);
    const [selectedSubmission, setSelectedSubmission] = useState(null);
    const{
        ContactForm,
        ContactFormSubmission
    } = useSelector(state=> state.contactManage);
    const dispatch = useDispatch();
    // Form Fields Configuration
    const [formFields, setFormFields] = useState([
        {
            id: '1',
            name: 'name',
            label: 'Full Name',
            type: 'text',
            placeholder: 'Enter your full name',
            required: true,
            visible: true,
            order: 1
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
            name: 'message',
            label: 'Message',
            type: 'textarea',
            placeholder: 'Please describe your inquiry in detail...',
            required: true,
            visible: true,
            order: 6
        },
        {
            id: '7',
            name: 'newsletter',
            label: 'Subscribe to Newsletter',
            type: 'checkbox',
            placeholder: '',
            required: false,
            visible: true,
            order: 7
        },
        {
            id: '8',
            name: 'budget',
            label: 'Project Budget',
            type: 'select',
            placeholder: 'Select budget range',
            required: false,
            visible: false,
            options: ['Under $1,000', '$1,000 - $5,000', '$5,000 - $10,000', '$10,000 - $25,000', '$25,000+'],
            order: 8
        }
    ]);

    // Contact Submissions
    const [submissions, setSubmissions] = useState([
        {
        id: '1',
        submittedAt: '2025-01-20 14:30:00',
        status: 'new',
        priority: 'medium',
        data: {
            name: 'John Smith',
            email: 'john.smith@example.com',
            phone: '+1 (555) 123-4567',
            company: 'Tech Solutions Inc.',
            subject: 'Technical Support',
            message: 'We are experiencing issues with file uploads larger than 2GB. The upload seems to fail after reaching 80% completion. This is affecting our daily operations.',
            newsletter: true
        },
        notes: '',
        assignedTo: 'Support Team'
        },
        {
        id: '2',
        submittedAt: '2025-01-20 11:15:00',
        status: 'in-progress',
        priority: 'high',
        data: {
            name: 'Sarah Johnson',
            email: 'sarah.j@marketing-pro.com',
            phone: '+1 (555) 987-6543',
            company: 'Marketing Pro Agency',
            subject: 'Sales Question',
            message: 'Hi, we are interested in your enterprise plan for our team of 50+ users. Could you provide detailed pricing and feature comparison?',
            newsletter: false
        },
        notes: 'Sent initial pricing information. Scheduled follow-up call for tomorrow.',
        assignedTo: 'Sales Team'
        },
        {
        id: '3',
        submittedAt: '2025-01-19 16:45:00',
        status: 'resolved',
        priority: 'low',
        data: {
            name: 'Michael Brown',
            email: 'mike.brown@freelancer.com',
            company: '',
            subject: 'General Inquiry',
            message: 'Is there a way to customize the download page branding for shared files?',
            newsletter: true
        },
        notes: 'Provided documentation link for custom branding features. User satisfied with response.',
        assignedTo: 'Support Team'
        },
        {
        id: '4',
        submittedAt: '2025-01-19 09:20:00',
        status: 'new',
        priority: 'urgent',
        data: {
            name: 'Emily Davis',
            email: 'emily@startup-xyz.com',
            phone: '+1 (555) 456-7890',
            company: 'Startup XYZ',
            subject: 'Bug Report',
            message: 'Critical bug: Password-protected files are not requiring passwords when accessed. This is a major security concern for our confidential documents.',
            newsletter: false
        },
        notes: '',
        assignedTo: 'Development Team'
        },
        {
        id: '5',
        submittedAt: '2025-01-18 13:10:00',
        status: 'closed',
        priority: 'medium',
        data: {
            name: 'David Wilson',
            email: 'david.wilson@corp.com',
            company: 'Corporate Solutions',
            subject: 'Feature Request',
            message: 'Would love to see integration with Slack for file sharing notifications. This would greatly improve our team workflow.',
            newsletter: true
        },
        notes: 'Feature request logged in product roadmap. Estimated for Q3 2025.',
        assignedTo: 'Product Team'
        }
    ]);

    const tabs = [
        { id: 'form-builder', name: 'Form Builder', icon: Settings },
        { id: 'submissions', name: 'Submissions', icon: Inbox },
        { id: 'preview', name: 'Form Preview', icon: Eye }
    ];

    // Form Field Functions
    const addFormField = () => {
        const newField = {
            name: '',
            label: '',
            type: 'text',
            placeholder: '',
            required: false,
            visible: true,
            order: formFields.length + 1
        };
        setFormFields([...formFields, newField]);
        setIsEditing(formFields.length + 1);
    };

    const updateFormField = (index, updates) => {
        setFormFields(formFields.map((f,i) => i === index ? { ...f, ...updates } : f));
    };

    const deleteFormField = (index) => {
        setFormFields(formFields.filter((f,i) => i !== index));
    };

    const toggleFieldVisibility = (index) => {
        setFormFields(formFields.map((f,i) => i === index ? { ...f, visible: !f.visible } : f));
    };

    // Submission Functions
    const updateSubmissionStatus = (id, status) => {
        setSubmissions(submissions.map((s) => s._id === id ? { ...s, status } : s));
        setSelectedSubmission({...selectedSubmission,status});
    };

    const updateSubmissionPriority = (id, priority) => {
        setSubmissions(submissions.map((s,i) => s._id === id ? { ...s, priority } : s));
        setSelectedSubmission({...selectedSubmission,priority});
    };

    const updateSubmissionNotes = (id, notes) => {
        console.log("Id: ",id,notes)
        setSubmissions(submissions.map((s,i) => s._id === id ? { ...s, notes } : s));
        setSelectedSubmission({...selectedSubmission,notes});
    };
    const handleSaveForm = ()=>{
        switch(activeTab){
            case "form-builder":
                handleUpdateForm();
                break;
            case 'submissions':
                handleUpdateSubmission();
                break;
        }
    }
    const handleUpdateForm = ()=>{
        const data = {
            formFields:formFields,
        }
        dispatch(updateContactUsForm(data));
    }
    const handleUpdateSubmission = ()=>{
        if(selectedSubmission){            
            dispatch(updateSubmission({submissionsId:selectedSubmission._id,data:selectedSubmission}));
        }
    }
    useEffect(()=>{
        if(ContactForm){
            setFormFields(ContactForm);
        }
    },[ContactForm])
    useEffect(()=>{
        if(ContactFormSubmission){
            setSubmissions(ContactFormSubmission);
        }
    },[ContactFormSubmission])
    useEffect(()=>{
        dispatch(fetchContactFormSubmission());
    },[])
    const getStatusColor = (status) => {
        switch (status) {
            case 'new': return 'bg-blue-100 text-blue-800';
            case 'in-progress': return 'bg-yellow-100 text-yellow-800';
            case 'resolved': return 'bg-green-100 text-green-800';
            case 'closed': return 'bg-gray-100 text-gray-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'low': return 'bg-gray-100 text-gray-800';
            case 'medium': return 'bg-blue-100 text-blue-800';
            case 'high': return 'bg-orange-100 text-orange-800';
            case 'urgent': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const renderFormBuilder = () => (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium text-gray-900">Contact Form Fields</h3>
                <button
                    onClick={addFormField}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Field
                </button>
            </div>

            <div className="space-y-4">
                <SortableList
                    items={formFields}
                    onReorder={(newList)=> setFormFields(newList)}
                    getId={(item)=> item._id || item.label || `Item-${Math.random()}` }
                    renderItem={(field,index)=>(
                        <div key={index} className={`bg-white shadow rounded-lg p-6 border-l-4 ${field.visible ? 'border-green-400' : 'border-gray-300'}`}>
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center space-x-3">
                                    <h4 className="text-md font-medium text-gray-900">
                                        {field.label || 'New Field'}
                                    </h4>
                                    <button
                                        onClick={() => toggleFieldVisibility(index)}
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
                                </div>
                                <div className="flex space-x-2">
                                    <button
                                        onClick={() => setIsEditing(isEditing === index ? null : index)}
                                        className="text-indigo-600 hover:text-indigo-900"
                                    >
                                        <Edit3 className="h-4 w-4" />
                                    </button>
                                    <button
                                        onClick={() => deleteFormField(index)}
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
                                            onChange={(e) => updateFormField(index, { name: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                            placeholder="fieldName"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Label</label>
                                        <input
                                            type="text"
                                            value={field.label}
                                            onChange={(e) => updateFormField(index, { label: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                            placeholder="Field Label"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Field Type</label>
                                        <select
                                            value={field.type}
                                            onChange={(e) => updateFormField(index, { type: e.target.value})}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        >
                                            <option value="text">Text</option>
                                            <option value="email">Email</option>
                                            <option value="tel">Phone</option>
                                            <option value="textarea">Textarea</option>
                                            <option value="select">Select</option>
                                            <option value="checkbox">Checkbox</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
                                        <input
                                            type="number"
                                            value={field.order}
                                            onChange={(e) => updateFormField(index, { order: parseInt(e.target.value) })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Placeholder</label>
                                        <input
                                            type="text"
                                            value={field.placeholder}
                                            onChange={(e) => updateFormField(index, { placeholder: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                            placeholder="Enter placeholder text"
                                        />
                                    </div>
                                    {field.type === 'select' && (
                                        <div className="md:col-span-2">
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Options (one per line)</label>
                                            <textarea
                                                rows={3}
                                                value={field.options?.join('\n') || ''}
                                                onChange={(e) => updateFormField(index, { options: e.target.value.split('\n').filter(o => o.trim()) })}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                placeholder="Option 1&#10;Option 2&#10;Option 3"
                                            />
                                        </div>
                                    )}
                                    <div className="md:col-span-2 flex items-center space-x-6">
                                        <div className="flex items-center">
                                            <input
                                                type="checkbox"
                                                id={`required-${field._id}`}
                                                checked={field.required}
                                                onChange={(e) => updateFormField(index, { required: e.target.checked })}
                                                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                            />
                                            <label htmlFor={`required-${field._id}`} className="ml-2 text-sm text-gray-700">
                                                Required Field
                                            </label>
                                        </div>
                                        <div className="flex items-center">
                                            <input
                                                type="checkbox"
                                                id={`visible-${field._id}`}
                                                checked={field.visible}
                                                onChange={(e) => updateFormField(index, { visible: e.target.checked })}
                                                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                            />
                                            <label htmlFor={`visible-${field._id}`} className="ml-2 text-sm text-gray-700">
                                            Visible on Form
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                                        <span><strong>Type:</strong> {field.type}</span>
                                        <span><strong>Name:</strong> {field.name}</span>
                                        <span><strong>Order:</strong> {field.order}</span>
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
                    )} 
                
                />
            </div>
        </div>
    );

    const renderSubmissions = () => (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium text-gray-900">Contact Form Submissions</h3>
                <div className="flex space-x-2">
                    <select className="px-3 py-2 border border-gray-300 rounded-md text-sm">
                        <option value="">All Status</option>
                        <option value="new">New</option>
                        <option value="in-progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                    </select>
                    <select className="px-3 py-2 border border-gray-300 rounded-md text-sm">
                        <option value="">All Priority</option>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Submissions List */}
                <div className="lg:col-span-2 space-y-4">
                    {submissions.map((submission,index) => (
                        <div
                            key={index}
                            className={`bg-white shadow rounded-lg p-6 cursor-pointer transition-all hover:shadow-md ${
                                selectedSubmission === submission._id ? 'ring-2 ring-indigo-500' : ''
                            }`}
                            onClick={() => setSelectedSubmission(submission)}
                        >
                            <div className="flex justify-between items-start mb-3">
                                <div>
                                    <h4 className="text-lg font-medium text-gray-900">{submission.data?.name}</h4>
                                    <p className="text-sm text-gray-600">{submission.data?.email}</p>
                                </div>
                                <div className="flex flex-col items-end space-y-2">
                                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(submission?.status)}`}>
                                        {submission?.status?.replace('-', ' ').toUpperCase()}
                                    </span>
                                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(submission?.priority)}`}>
                                        {submission?.priority?.toUpperCase()}
                                    </span>
                                </div>
                            </div>
                            
                            <div className="mb-3">
                                <div className="flex items-center space-x-4 text-sm text-gray-600 mb-2">
                                    <span><strong>Subject:</strong> {submission?.data?.subject}</span>
                                    {submission?.data?.company && (
                                        <span><strong>Company:</strong> {submission?.data?.company}</span>
                                    )}
                                </div>
                                <p className="text-sm text-gray-700 line-clamp-2">{submission?.data?.message}</p>
                            </div>
                            
                            <div className="flex justify-between items-center text-xs text-gray-500">
                                <span>Submitted: {new Date(submission.submittedAt).toLocaleString()}</span>
                                {submission.assignedTo && (
                                    <span>Assigned to: {submission.assignedTo}</span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Submission Detail */}
                <div className="lg:col-span-1">
                    {selectedSubmission ? (
                        <div className="bg-white shadow rounded-lg p-6 sticky top-4">
                            {(() => {
                                return (
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-start">
                                            <h4 className="text-lg font-medium text-gray-900">Submission Details</h4>
                                            <MessageSquare className="h-5 w-5 text-gray-400" />
                                        </div>

                                        <div className="space-y-3">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                                                <select
                                                    value={selectedSubmission.status}
                                                    onChange={(e) => updateSubmissionStatus(selectedSubmission._id, e.target.value)}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                >
                                                    <option value="new">New</option>
                                                    <option value="in-progress">In Progress</option>
                                                    <option value="resolved">Resolved</option>
                                                    <option value="closed">Closed</option>
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                                                <select
                                                    value={selectedSubmission.priority}
                                                    onChange={(e) => updateSubmissionPriority(selectedSubmission._id, e.target.value)}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                >
                                                    <option value="low">Low</option>
                                                    <option value="medium">Medium</option>
                                                    <option value="high">High</option>
                                                    <option value="urgent">Urgent</option>
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Internal Notes</label>
                                                <textarea
                                                    rows={4}
                                                    value={selectedSubmission.notes}
                                                    onChange={(e) => updateSubmissionNotes(selectedSubmission._id, e.target.value)}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                    placeholder="Add internal notes..."
                                                />
                                            </div>
                                        </div>

                                        <div className="border-t pt-4">
                                            <h5 className="text-sm font-medium text-gray-900 mb-3">Submitted Data</h5>
                                            <div className="space-y-2">
                                                {Object.entries(selectedSubmission.data).map(([key, value]) => (
                                                    <div key={key} className="text-sm">
                                                        <span className="font-medium text-gray-700 capitalize">{key.replace(/([A-Z])/g, ' $1')}:</span>
                                                        <span className="ml-2 text-gray-600">
                                                            {typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="border-t pt-4 text-xs text-gray-500">
                                            <p>Submitted: {new Date(selectedSubmission.submittedAt).toLocaleString()}</p>
                                            {selectedSubmission.assignedTo && (
                                                <p>Assigned to: {selectedSubmission.assignedTo}</p>
                                            )}
                                        </div>
                                    </div>
                                );
                            })()}
                        </div>
                    ) : (
                        <div className="bg-white shadow rounded-lg p-6 text-center text-gray-500">
                            <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                            <p>Select a submission to view details</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );

    const renderFormPreview = () => {
        const visibleFields = formFields.filter(f => f.visible).sort((a, b) => a.order - b.order);
        
        return (
            <div className="space-y-6">
                <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium text-gray-900">Contact Form Preview</h3>
                    <p className="text-sm text-gray-600">This is how the form will appear on your website</p>
                </div>

                <div className="max-w-2xl mx-auto bg-white shadow-lg rounded-lg p-8">
                    <div className="text-center mb-8">
                        <h2 className="text-3xl font-bold text-gray-900 mb-4">Contact Us</h2>
                        <p className="text-lg text-gray-600">
                            Get in touch with our team. We'd love to hear from you.
                        </p>
                    </div>

                    <form className="space-y-6">
                        {visibleFields.map((field,index) => (
                            <div key={index}>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    {field.label}
                                    {field.required && <span className="text-red-500 ml-1">*</span>}
                                </label>
                                
                                {field.type === 'textarea' ? (
                                    <textarea
                                        rows={4}
                                        placeholder={field.placeholder}
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                        disabled
                                    />
                                ) : field.type === 'select' ? (
                                    <select
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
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
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                        disabled
                                    />
                                )}
                            </div>
                        ))}

                        <div className="pt-4">
                            <button
                                type="button"
                                className="w-full bg-indigo-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-indigo-700 transition-colors cursor-not-allowed opacity-75"
                                disabled
                            >
                                Send Message
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold text-gray-900">Contact Us Management</h1>
                <div className="flex space-x-3">
                    <button className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
                        <Eye className="h-4 w-4 mr-2" />
                        View Live Form
                    </button>
                    <button
                        onClick={handleSaveForm} 
                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
                        <Save className="h-4 w-4 mr-2" />
                        Save Changes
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
                    {activeTab === 'form-builder' && renderFormBuilder()}
                    {activeTab === 'submissions' && renderSubmissions()}
                    {activeTab === 'preview' && renderFormPreview()}
                </div>
            </div>
        </div>
    );
};