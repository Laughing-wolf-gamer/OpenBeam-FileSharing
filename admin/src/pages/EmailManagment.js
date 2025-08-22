import React, { useEffect, useRef, useState } from 'react';
import { Send, Mail, Plus, Trash2, Edit3, Eye, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { adminSendEmail } from '../store-slice/email-slice';


export const EmailManagement = () => {
	const{
		isLoading,
	} = useSelector(state=> state.emails);
	const dispatch = useDispatch();
	const [activeTab, setActiveTab] = useState('compose');
	const [isEditing, setIsEditing] = useState(null);
	const [selectedTemplate, setSelectedTemplate] = useState('');

	// Email Composition State
	const [emailData, setEmailData] = useState({
		type:'promotional',
		to: '',
		cc: '',
		bcc: '',
		subject: '',
		content: '',
		priority: 'normal'
	});
	const [body, setBody] = useState('');
	const bodyRef = useRef(null);

	const handleBodyChange = (e) => {
		setBody(e.target.innerHTML);
	};

	useEffect(() => {
		if (bodyRef.current) {
			bodyRef.current.innerText = body;
		}
	}, []);

	// Email Templates
	const [templates, setTemplates] = useState([
		{
		id: '1',
		name: 'Welcome Email',
		subject: 'Welcome to {{companyName}} - Get Started!',
		content: `Hello {{userName}},

	Welcome to {{companyName}}! We're excited to have you on board.

	Here's what you can do to get started:
	1. Upload your first file
	2. Share it securely with password protection
	3. Track downloads and engagement

	If you have any questions, don't hesitate to reach out to our support team.

	Best regards,
	The {{companyName}} Team

	---
	{{companyName}}
	{{supportEmail}}`,
		category: 'Onboarding',
		variables: ['userName', 'companyName', 'supportEmail'],
		createdAt: '2025-01-15',
		lastUsed: '2025-01-20'
		},
		{
		id: '2',
		name: 'File Shared Notification',
		subject: '{{senderName}} shared a file with you',
		content: `Hello {{recipientName}},

	{{senderName}} has shared a file with you: "{{fileName}}"

	File Details:
	- Size: {{fileSize}}
	- Expires: {{expiryDate}}
	{{#if passwordProtected}}
	- This file is password protected. The password will be sent separately.
	{{/if}}

	Download Link: {{downloadLink}}

	This link will expire on {{expiryDate}}. Please download the file before then.

	Best regards,
	{{companyName}} Team`,
		category: 'File Sharing',
		variables: ['recipientName', 'senderName', 'fileName', 'fileSize', 'expiryDate', 'downloadLink', 'companyName'],
		createdAt: '2025-01-10',
		lastUsed: '2025-01-20'
		},
		{
		id: '3',
		name: 'Password Delivery',
		subject: 'Password for {{fileName}}',
		content: `Hello {{recipientName}},

	Here is the password to access the file "{{fileName}}" shared by {{senderName}}:

	Password: {{password}}

	Please keep this password secure and do not share it with unauthorized individuals.

	Download Link: {{downloadLink}}

	Best regards,
	{{companyName}} Team`,
		category: 'Security',
		variables: ['recipientName', 'senderName', 'fileName', 'password', 'downloadLink', 'companyName'],
		createdAt: '2025-01-12'
		},
		{
		id: '4',
		name: 'Support Response',
		subject: 'Re: {{ticketSubject}} - Ticket #{{ticketNumber}}',
		content: `Hello {{customerName}},

	Thank you for contacting our support team regarding: {{ticketSubject}}

	{{responseContent}}

	If you have any additional questions or concerns, please don't hesitate to reply to this email or contact us at {{supportEmail}}.

	We appreciate your business and look forward to serving you.

	Best regards,
	{{agentName}}
	{{companyName}} Support Team

	Ticket #{{ticketNumber}}`,
		category: 'Support',
		variables: ['customerName', 'ticketSubject', 'ticketNumber', 'responseContent', 'supportEmail', 'agentName', 'companyName'],
		createdAt: '2025-01-08'
		},
		{
		id: '5',
		name: 'Expiration Reminder',
		subject: 'Reminder: {{fileName}} expires in 24 hours',
		content: `Hello {{recipientName}},

	This is a friendly reminder that the file "{{fileName}}" shared with you by {{senderName}} will expire in 24 hours.

	File Details:
	- Shared on: {{sharedDate}}
	- Expires on: {{expiryDate}}
	- Downloads remaining: {{downloadsRemaining}}

	If you still need access to this file after the expiration date, please contact {{senderName}} directly.

	Download Link: {{downloadLink}}

	Best regards,
	{{companyName}} Team`,
		category: 'Notifications',
		variables: ['recipientName', 'fileName', 'senderName', 'sharedDate', 'expiryDate', 'downloadsRemaining', 'downloadLink', 'companyName'],
		createdAt: '2025-01-14'
		}
	]);

	// Sent Emails History
	const [sentEmails, setSentEmails] = useState([
		{
		id: '1',
		from: 'admin@fileshare.com',
		to: ['john.doe@example.com'],
		subject: 'Welcome to FileShare - Get Started!',
		content: 'Welcome email content...',
		template: 'Welcome Email',
		status: 'opened',
		sentAt: '2025-01-20 14:30:00',
		deliveredAt: '2025-01-20 14:30:15',
		openedAt: '2025-01-20 15:45:22',
		priority: 'normal'
		},
		{
		id: '2',
		from: 'support@fileshare.com',
		to: ['sarah.johnson@company.com'],
		cc: ['manager@company.com'],
		subject: 'Re: Technical Support Issue - Ticket #12345',
		content: 'Support response content...',
		template: 'Support Response',
		status: 'delivered',
		sentAt: '2025-01-20 11:15:00',
		deliveredAt: '2025-01-20 11:15:08',
		priority: 'high'
		},
		{
		id: '3',
		from: 'noreply@fileshare.com',
		to: ['mike.brown@freelancer.com'],
		subject: 'Password for ProjectFiles.zip',
		content: 'Password delivery content...',
		template: 'Password Delivery',
		status: 'sent',
		sentAt: '2025-01-20 09:45:00',
		priority: 'normal'
		},
		{
		id: '4',
		from: 'notifications@fileshare.com',
		to: ['team@startup.com', 'ceo@startup.com'],
		subject: 'Reminder: QuarterlyReport.pdf expires in 24 hours',
		content: 'Expiration reminder content...',
		template: 'Expiration Reminder',
		status: 'failed',
		sentAt: '2025-01-19 16:20:00',
		priority: 'normal'
		},
		{
		id: '5',
		from: 'admin@fileshare.com',
		to: ['emily.davis@agency.com'],
		subject: 'Marketing Assets shared with you',
		content: 'File sharing notification...',
		template: 'File Shared Notification',
		status: 'opened',
		sentAt: '2025-01-19 13:10:00',
		deliveredAt: '2025-01-19 13:10:12',
		openedAt: '2025-01-19 14:22:18',
		priority: 'normal'
		}
	]);

	const tabs = [
		{ id: 'compose', name: 'Compose Email', icon: Mail },
		{ id: 'templates', name: 'Email Templates', icon: Edit3 },
		{ id: 'history', name: 'Email History', icon: Clock }
	];

	// Template Functions
	const addTemplate = () => {
		const newTemplate = {
			id: Date.now().toString(),
			name: '',
			subject: '',
			content: '',
			category: 'General',
			variables: [],
		};
		setTemplates([...templates, newTemplate]);
		setIsEditing(newTemplate.id);
	};

	const updateTemplate = (id, updates) => {
		setTemplates(templates.map(t => t.id === id ? { ...t, ...updates } : t));
	};

	const deleteTemplate = (id) => {
		setTemplates(templates.filter(t => t.id !== id));
	};

	const loadTemplate = (templateId) => {
		const template = templates.find(t => t.id === templateId);
		if (template) {
			setEmailData({
				...emailData,
				subject: template.subject,
				content: template.content
			});
			setSelectedTemplate(templateId);
		}
	};

	// Email Functions
	const sendEmail = () => {
		const newEmail = {
			type: emailData.type,
			from: emailData.from,
			to: emailData.to.split(',').map(email => email.trim()),
			cc: emailData.cc ? emailData.cc.split(',').map(email => email.trim()) : undefined,
			bcc: emailData.bcc ? emailData.bcc.split(',').map(email => email.trim()) : undefined,
			subject: emailData.subject,
			content: emailData.content,
			template: selectedTemplate ? templates.find(t => t.id === selectedTemplate)?.name : undefined,
			status: 'sent',
			sentAt: new Date().toISOString().replace('T', ' ').split('.')[0],
			priority: emailData.priority
		};
		dispatch(adminSendEmail(newEmail));
		// setSentEmails([newEmail, ...sentEmails]);
		
		// Reset form
		setEmailData({
			from: 'admin@fileshare.com',
			to: '',
			cc: '',
			bcc: '',
			subject: '',
			content: '',
			priority: 'normal'
		});
		setSelectedTemplate('');
		
		// Update template last used
		if (selectedTemplate) {
		updateTemplate(selectedTemplate, { lastUsed: new Date().toISOString().split('T')[0] });
		}
	};

	const getStatusIcon = (status) => {
		switch (status) {
		case 'sent': return <Clock className="h-4 w-4 text-blue-500" />;
		case 'delivered': return <CheckCircle className="h-4 w-4 text-green-500" />;
		case 'opened': return <Eye className="h-4 w-4 text-purple-500" />;
		case 'failed': return <XCircle className="h-4 w-4 text-red-500" />;
		default: return <AlertCircle className="h-4 w-4 text-gray-500" />;
		}
	};

	const getStatusColor = (status) => {
		switch (status) {
		case 'sent': return 'bg-blue-100 text-blue-800';
		case 'delivered': return 'bg-green-100 text-green-800';
		case 'opened': return 'bg-purple-100 text-purple-800';
		case 'failed': return 'bg-red-100 text-red-800';
		default: return 'bg-gray-100 text-gray-800';
		}
	};

	const getPriorityColor = (priority) => {
		switch (priority) {
			case 'low': return 'bg-gray-100 text-gray-800';
			case 'normal': return 'bg-blue-100 text-blue-800';
			case 'high': return 'bg-red-100 text-red-800';
			default: return 'bg-blue-100 text-blue-800';
		}
	};

	const renderComposeTab = () => (
		<div className="space-y-6">
			<div className="bg-white shadow rounded-lg p-6">
				<h3 className="text-lg font-medium text-gray-900 mb-6">Compose New Email</h3>
				
				<div className="space-y-4">
					{/* Template Selection */}
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">Use Template (Optional)</label>
						<div className="flex space-x-3">
							<select
								value={selectedTemplate}
								onChange={(e) => setSelectedTemplate(e.target.value)}
								className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
							>
								<option value="">Select a template...</option>
								{templates.map((template) => (
								<option key={template.id} value={template.id}>
									{template.name} ({template.category})
								</option>
								))}
							</select>
							<button
								onClick={() => selectedTemplate && loadTemplate(selectedTemplate)}
								disabled={!selectedTemplate}
								className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
							>
								Load Template
							</button>
						</div>
					</div>


					{/* To Email */}
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">To (comma-separated)</label>
						<input
							type="text"
							value={emailData.to}
							onChange={(e) => setEmailData({ ...emailData, to: e.target.value })}
							className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
							placeholder="recipient1@example.com, recipient2@example.com"
						/>
					</div>

					{/* CC and BCC */}
					<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">CC (Optional)</label>
							<input
								type="text"
								value={emailData.cc}
								onChange={(e) => setEmailData({ ...emailData, cc: e.target.value })}
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
								placeholder="cc@example.com"
							/>
						</div>
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">BCC (Optional)</label>
							<input
								type="text"
								value={emailData.bcc}
								onChange={(e) => setEmailData({ ...emailData, bcc: e.target.value })}
								className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
								placeholder="bcc@example.com"
							/>
						</div>
					</div>

					{/* Priority */}
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
						<select
							value={emailData.priority}
							onChange={(e) => setEmailData({ ...emailData, priority: e.target.value})}
							className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
						>
							<option value="low">Low</option>
							<option value="normal">Normal</option>
							<option value="high">High</option>
						</select>
					</div>
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">Email Type</label>
						<select
							value={emailData.type}
							onChange={(e) => setEmailData({ ...emailData, type: e.target.value})}
							className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
						>
							<option value="promotional">Promotional</option>
							<option value="transactional">Transactional</option>
							<option value="notification">Notification</option>
						</select>
					</div>

					{/* Subject */}
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">Subject</label>
						<input
							type="text"
							value={emailData.subject}
							onChange={(e) => setEmailData({ ...emailData, subject: e.target.value })}
							className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
							placeholder="Email subject"
						/>
					</div>

					{/* Content */}
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">Message Content</label>
						<div
							contentEditable
							suppressContentEditableWarning
							ref={bodyRef}
							onInput={handleBodyChange}
							style={{ minHeight: '120px', outline: 'none' }}
						/>
					</div>

					{/* Send Button */}
					<div className="flex justify-end space-x-3">
						<button
							onClick={() => setEmailData({
								from: 'admin@fileshare.com',
								to: '',
								cc: '',
								bcc: '',
								subject: '',
								content: '',
								priority: 'normal'
							})}
							className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
						>
							Clear
						</button>
						<button
							onClick={sendEmail}
							disabled={!emailData.from || !emailData.to || !emailData.subject || !emailData.content}
							className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
						>
							<Send className="h-4 w-4 mr-2" />
							Send Email
						</button>
					</div>
				</div>
			</div>
		</div>
	);

	const renderTemplatesTab = () => (
		<div className="space-y-6">
		<div className="flex justify-between items-center">
			<h3 className="text-lg font-medium text-gray-900">Email Templates</h3>
			<button
			onClick={addTemplate}
			className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
			>
			<Plus className="h-4 w-4 mr-2" />
			Add Template
			</button>
		</div>

		<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
			{templates.map((template) => (
			<div key={template.id} className="bg-white shadow rounded-lg p-6">
				<div className="flex justify-between items-start mb-4">
				<div className="flex items-center space-x-3">
					<h4 className="text-md font-medium text-gray-900">
					{template.name || 'New Template'}
					</h4>
					<span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
					{template.category}
					</span>
				</div>
				<div className="flex space-x-2">
					<button
					onClick={() => setIsEditing(isEditing === template.id ? null : template.id)}
					className="text-indigo-600 hover:text-indigo-900"
					>
					<Edit3 className="h-4 w-4" />
					</button>
					<button
					onClick={() => deleteTemplate(template.id)}
					className="text-red-600 hover:text-red-900"
					>
					<Trash2 className="h-4 w-4" />
					</button>
				</div>
				</div>

				{isEditing === template.id ? (
				<div className="space-y-4">
					<div>
					<label className="block text-sm font-medium text-gray-700 mb-1">Template Name</label>
					<input
						type="text"
						value={template.name}
						onChange={(e) => updateTemplate(template.id, { name: e.target.value })}
						className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
					/>
					</div>
					<div>
					<label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
					<select
						value={template.category}
						onChange={(e) => updateTemplate(template.id, { category: e.target.value })}
						className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
					>
						<option value="General">General</option>
						<option value="Onboarding">Onboarding</option>
						<option value="File Sharing">File Sharing</option>
						<option value="Security">Security</option>
						<option value="Support">Support</option>
						<option value="Notifications">Notifications</option>
						<option value="Marketing">Marketing</option>
					</select>
					</div>
					<div>
					<label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
					<input
						type="text"
						value={template.subject}
						onChange={(e) => updateTemplate(template.id, { subject: e.target.value })}
						className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
					/>
					</div>
					<div>
					<label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
					<textarea
						rows={8}
						value={template.content}
						onChange={(e) => updateTemplate(template.id, { content: e.target.value })}
						className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
					/>
					</div>
					<div>
					<label className="block text-sm font-medium text-gray-700 mb-1">Variables (comma-separated)</label>
					<input
						type="text"
						value={template.variables.join(', ')}
						onChange={(e) => updateTemplate(template.id, { variables: e.target.value.split(',').map(v => v.trim()).filter(v => v) })}
						className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
						placeholder="userName, companyName, fileName"
					/>
					</div>
				</div>
				) : (
				<div className="space-y-3">
					<div>
					<p className="text-sm font-medium text-gray-700">Subject:</p>
					<p className="text-sm text-gray-600">{template.subject}</p>
					</div>
					<div>
					<p className="text-sm text-gray-700 line-clamp-3">{template.content}</p>
					</div>
					<div className="flex items-center justify-between text-xs text-gray-500">
					<span>Variables: {template.variables.length}</span>
					<span>Created: {template.createdAt}</span>
					{template.lastUsed && <span>Last used: {template.lastUsed}</span>}
					</div>
				</div>
				)}
			</div>
			))}
		</div>
		</div>
	);

	const renderHistoryTab = () => (
		<div className="space-y-6">
		<div className="flex justify-between items-center">
			<h3 className="text-lg font-medium text-gray-900">Email History</h3>
			<div className="flex space-x-2">
			<select className="px-3 py-2 border border-gray-300 rounded-md text-sm">
				<option value="">All Status</option>
				<option value="sent">Sent</option>
				<option value="delivered">Delivered</option>
				<option value="opened">Opened</option>
				<option value="failed">Failed</option>
			</select>
			<select className="px-3 py-2 border border-gray-300 rounded-md text-sm">
				<option value="">All Priority</option>
				<option value="low">Low</option>
				<option value="normal">Normal</option>
				<option value="high">High</option>
			</select>
			</div>
		</div>

		<div className="bg-white shadow overflow-hidden rounded-lg">
			<div className="overflow-x-auto">
			<table className="min-w-full divide-y divide-gray-200">
				<thead className="bg-gray-50">
				<tr>
					<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
					Email Details
					</th>
					<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
					Recipients
					</th>
					<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
					Status
					</th>
					<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
					Priority
					</th>
					<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
					Sent At
					</th>
					<th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
					Actions
					</th>
				</tr>
				</thead>
				<tbody className="bg-white divide-y divide-gray-200">
				{sentEmails.map((email) => (
					<tr key={email.id} className="hover:bg-gray-50">
					<td className="px-6 py-4 whitespace-nowrap">
						<div>
						<div className="text-sm font-medium text-gray-900">{email.subject}</div>
						<div className="text-sm text-gray-500">From: {email.from}</div>
						{email.template && (
							<div className="text-xs text-indigo-600">Template: {email.template}</div>
						)}
						</div>
					</td>
					<td className="px-6 py-4 whitespace-nowrap">
						<div className="text-sm text-gray-900">
						To: {email.to.join(', ')}
						{email.cc && <div className="text-xs text-gray-500">CC: {email.cc.join(', ')}</div>}
						{email.bcc && <div className="text-xs text-gray-500">BCC: {email.bcc.join(', ')}</div>}
						</div>
					</td>
					<td className="px-6 py-4 whitespace-nowrap">
						<div className="flex items-center space-x-2">
						{getStatusIcon(email.status)}
						<span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(email.status)}`}>
							{email.status.charAt(0).toUpperCase() + email.status.slice(1)}
						</span>
						</div>
						{email.deliveredAt && (
						<div className="text-xs text-gray-500 mt-1">
							Delivered: {new Date(email.deliveredAt).toLocaleString()}
						</div>
						)}
						{email.openedAt && (
						<div className="text-xs text-gray-500">
							Opened: {new Date(email.openedAt).toLocaleString()}
						</div>
						)}
					</td>
					<td className="px-6 py-4 whitespace-nowrap">
						<span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getPriorityColor(email.priority)}`}>
						{email.priority.charAt(0).toUpperCase() + email.priority.slice(1)}
						</span>
					</td>
					<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
						{new Date(email.sentAt).toLocaleString()}
					</td>
					<td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
						<div className="flex space-x-2">
						<button className="text-indigo-600 hover:text-indigo-900">
							<Eye className="h-4 w-4" />
						</button>
						<button className="text-green-600 hover:text-green-900">
							<Send className="h-4 w-4" />
						</button>
						</div>
					</td>
					</tr>
				))}
				</tbody>
			</table>
			</div>
		</div>
		</div>
	);

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-semibold text-gray-900">Email Management</h1>
					<div className="flex space-x-3">
					<button className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
						<Eye className="h-4 w-4 mr-2" />
						Email Settings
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
				{activeTab === 'compose' && renderComposeTab()}
				{activeTab === 'templates' && renderTemplatesTab()}
				{activeTab === 'history' && renderHistoryTab()}
				</div>
			</div>
		</div>
	);
};