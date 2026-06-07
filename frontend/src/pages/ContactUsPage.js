import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';

import * as LucidIcon from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL } from '../config';
import { useToast } from '../hooks/use-toast';
import logger from '../utils/logger.utils';

export const ContactUsPage = () => {
	const{user} = useAuth();
	const{
		isLoading,
		contactUs,
		legalSetting,
		// contactFormMeta,
		// ContactForm,
		handleSubmitContactQuery,
	} = useData();
	logger.info("Rendering ContactUsPage with contactFormMeta:", legalSetting);
	const { toast } = useToast();

	const [formData, setFormData] = useState({});
	const [errors, setErrors] = useState({});
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [submitStatus, setSubmitStatus] = useState('idle');

	const getIcon = (iconName) => {
		return LucidIcon[iconName] || LucidIcon.MessageCircle;
	};
	const ContactForm = useMemo(() => {
		if(contactUs?.ContactForm){
			return contactUs.ContactForm;
		}
	},[contactUs?.ContactForm]);
	const contactFormMeta = useMemo(() => {
		if(legalSetting?.contactFormMeta){
			return legalSetting.contactFormMeta;	
		}
	},[legalSetting?.contactFormMeta])

	const validateField = (field, value) => {
		if (field.required && (!value || (typeof value === 'string' && !value.trim()))) {
			return `${field.label} is required`;
		}

		if (field.validation && value) {
			const { minLength, maxLength, pattern, min, max } = field.validation;

			if (minLength && value.length < minLength) {
				return `${field.label} must be at least ${minLength} characters`;
			}

			if (maxLength && value.length > maxLength) {
				return `${field.label} must be no more than ${maxLength} characters`;
			}

			if (pattern && !new RegExp(pattern).test(value)) {
				if (field.type === 'email') {
					return 'Please enter a valid email address';
				} else if (field.type === 'url') {
					return 'Please enter a valid URL';
				} else if (field.type === 'tel') {
					return 'Please enter a valid phone number';
				}
				return `${field.label} format is invalid`;
			}

			if (field.type === 'number') {
				const numValue = Number(value);
				if (min !== undefined && numValue < min) {
					return `${field.label} must be at least ${min}`;
				}
				if (max !== undefined && numValue > max) {
					return `${field.label} must be no more than ${max}`;
				}
			}
		}

		return '';
	};

	const handleInputChange = (field, value) => {
		setFormData(prev => ({
			...prev,
			[field.name]: value
		}));

		// Clear error when user starts typing
		if (errors[field.name]) {
			setErrors(prev => ({
				...prev,
				[field.name]: ''
			}));
		}
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		
		if (!contactFormMeta) return;

		// Validate all fields
		const newErrors = {};
		ContactForm.forEach(field => {
			const error = validateField(field, formData[field.name]);
			if (error) {
				newErrors[field.name] = error;
			}
		});

		setErrors(newErrors);

		if (Object.keys(newErrors).length > 0) {
			return;
		}

		setIsSubmitting(true);
		setSubmitStatus('idle');

		try {
			const userId = user?._id ?? ''
			await handleSubmitContactQuery({...formData, userId});
			setSubmitStatus('success');
			// Reset form
			const resetFormData = {};
			ContactForm.forEach(field => {
				if (field.type === 'checkbox') {
					resetFormData[field.name] = false;
				} else {
					resetFormData[field.name] = '';
				}
			});
			setFormData(resetFormData);
			toast({
				title: "Success",
				description: "Message Sent!",
				variant: "success",
			});
		} catch (error) {
			setSubmitStatus('error');
			toast({
				title: "Error",
				description: "Failed to send message. Please try again.",
				variant: "destructive",
			});
		} finally {
			setIsSubmitting(false);
		}
	};
	const renderField = (field) => {
		const Icon = getIcon(field.icon);
		const error = errors[field.name];
		const value = formData[field.name];

		switch (field.type) {
			case 'textarea':
				return (
					<div key={field._id} className={field.gridColumn === 'half' ? 'md:col-span-1' : 'md:col-span-2'}>
						<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
							{field.label}
							{field.required && <span className="text-error-500 ml-1">*</span>}
						</label>
						<div className="relative">
							<textarea
								name={field.name}
								value={value}
								onChange={(e) => handleInputChange(field, e.target.value)}
								placeholder={field.placeholder}
								rows={4}
								className={`w-full rounded-md border shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white ${
								error 
									? 'border-error-600 focus:ring-error-500 focus:border-error-500' 
									: 'border-gray-300 dark:border-gray-600'
								} ${field.icon ? 'pl-10' : 'pl-4'} pr-4 py-2`}
							/>
							{field.icon && (
								<div className="absolute inset-y-0 left-0 pl-3 flex items-start pt-3 pointer-events-none">
									<Icon className="h-4 w-4 text-gray-400" />
								</div>
							)}
						</div>
						{error && (
							<p className="mt-1 text-sm text-error-600 dark:text-error-400">{error}</p>
						)}
						{field.helpText && !error && (
							<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{field.helpText}</p>
						)}
					</div>
				);

			case 'select':
				return (
					<div key={field._id} className={field.gridColumn === 'half' ? 'md:col-span-1' : 'md:col-span-2'}>
						<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
							{field.label}
							{field.required && <span className="text-error-500 ml-1">*</span>}
						</label>
						<div className="relative">
							<select
								name={field.name}
								value={value}
								onChange={(e) => handleInputChange(field, e.target.value)}
								className={`w-full rounded-md border shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white ${
								error 
									? 'border-error-600 focus:ring-error-500 focus:border-error-500' 
									: 'border-gray-300 dark:border-gray-600'
								} ${field.icon ? 'pl-10' : 'pl-4'} pr-4 py-2`}
							>
								<option value={''}>
									Select Option
								</option>
								{field.options?.map((option,i) => (
									<option key={i} value={option}>
										{option}
									</option>
								))}
							</select>
							{field.icon && (
								<div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
									<Icon className="h-4 w-4 text-gray-400" />
								</div>
							)}
						</div>
						{error && (
							<p className="mt-1 text-sm text-error-600 dark:text-error-400">{error}</p>
						)}
						{field.helpText && !error && (
							<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{field.helpText}</p>
						)}
					</div>
				);

			case 'radio':
				return (
					<div key={field._id} className={field.gridColumn === 'half' ? 'md:col-span-1' : 'md:col-span-2'}>
						<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
							{field.label}
							{field.required && <span className="text-error-500 ml-1">*</span>}
						</label>
						<div className="space-y-2">
							{field.options?.map(option => (
								<div key={option.value} className="flex items-center">
									<input
										type="radio"
										name={field.name}
										value={option.value}
										checked={value === option.value}
										onChange={(e) => handleInputChange(field, e.target.value)}
										className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300"
									/>
									<label className="ml-2 text-sm text-gray-700 dark:text-gray-300">
										{option.label}
									</label>
								</div>
							))}
						</div>
						{error && (
							<p className="mt-1 text-sm text-error-600 dark:text-error-400">{error}</p>
						)}
						{field.helpText && !error && (
							<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{field.helpText}</p>
						)}
					</div>
				);

			case 'checkbox':
				return (
					<div key={field._id} className={field.gridColumn === 'half' ? 'md:col-span-1' : 'md:col-span-2'}>
						<div className="flex items-center">
							<input
								type="checkbox"
								name={field.name}
								checked={value}
								onChange={(e) => handleInputChange(field, e.target.checked)}
								className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
							/>
							<label className="ml-2 text-sm text-gray-700 dark:text-gray-300">
								{field.label}
								{field.required && <span className="text-error-500 ml-1">*</span>}
							</label>
						</div>
						{error && (
							<p className="mt-1 text-sm text-error-600 dark:text-error-400">{error}</p>
						)}
						{field.helpText && !error && (
							<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{field.helpText}</p>
						)}
					</div>
				);

			case 'file':
				return (
					<div key={field._id} className={field.gridColumn === 'half' ? 'md:col-span-1' : 'md:col-span-2'}>
						<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
							{field.label}
							{field.required && <span className="text-error-500 ml-1">*</span>}
						</label>
						<input
							type="file"
							name={field.name}
							onChange={(e) => handleInputChange(field, e.target.files?.[0])}
							className={`w-full rounded-md border shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white ${
								error 
								? 'border-error-600 focus:ring-error-500 focus:border-error-500' 
								: 'border-gray-300 dark:border-gray-600'
							} px-4 py-2`}
							/>
						{error && (
							<p className="mt-1 text-sm text-error-600 dark:text-error-400">{error}</p>
						)}
						{field.helpText && !error && (
							<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{field.helpText}</p>
						)}
					</div>
				);

			default:
				return (
					<div key={field._id} className={field.gridColumn === 'half' ? 'md:col-span-1' : 'md:col-span-2'}>
						<Input
							label={field.label}
							type={field.type}
							name={field.name}
							value={value}
							onChange={(e) => handleInputChange(field, e.target.value)}
							placeholder={field.placeholder}
							error={error}
							helperText={!error ? field.helpText : undefined}
							leftIcon={field.icon ? <Icon className="h-4 w-4" /> : undefined}
							required={field.required}
							fullWidth
						/>
					</div>
				);
			}
	};

	if (!contactFormMeta) {
		return (
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
				<h1 className="text-3xl font-bold text-gray-900 dark:text-white">Contact Page Not Available</h1>
				<p className="mt-4 text-xl text-gray-600 dark:text-gray-300">
					We're unable to load the contact page at this time. Please try again later.
				</p>
			</div>
		);
	}

	return (
		<div className="bg-gray-50 dark:bg-gray-900">
			<SEOManager
				pageType='webpage'
				title={contactFormMeta?.title}
				description={contactFormMeta?.description}
				keywords={contactFormMeta?.keywords}
				canonical={`${CLIENT_URL}/contact`}
			/>
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				{/* Header */}
				<div className="text-center mb-12">
					<motion.h1
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						className="text-4xl font-bold text-gray-900 dark:text-white sm:text-5xl"
					>
						{contactFormMeta?.title}
					</motion.h1>
					<motion.p
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.1 }}
						className="mt-4 text-xl text-gray-600 dark:text-gray-300"
					>
						{contactFormMeta?.subtitle}
					</motion.p>
					<motion.p
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.2 }}
						className="mt-2 text-lg text-gray-500 dark:text-gray-400 max-w-3xl mx-auto"
					>
						{contactFormMeta?.description}
					</motion.p>
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
					{/* Contact Information */}
					<div className="lg:col-span-1">
						<div className="space-y-6 md:sticky md:top-10 md:self-start">
							{contactFormMeta && contactFormMeta.contactInfo.length > 0 && contactFormMeta.contactInfo.filter(c => c.visible).map((info, index) => {
								const Icon = getIcon(info.icon);
								return (
									<motion.div
										key={index}
										initial={{ opacity: 0, x: -20 }}
										animate={{ opacity: 1, x: 0 }}
										transition={{ delay: index * 0.1 }}
									>
										<Card>
											<CardContent className="p-6">
												<div className="flex items-start">
													<div className="flex-shrink-0">
														<div className="h-10 w-10 bg-primary-100 dark:bg-primary-900/20 rounded-lg flex items-center justify-center">
															<Icon className="h-5 w-5 text-primary-600 dark:text-primary-400" />
														</div>
													</div>
													<div className="ml-4">
														<h3 className="text-lg font-medium text-gray-900 dark:text-white">
															{info.label}
														</h3>
														{info.link ? (
															<a
																href={info.link}
																target="_blank"
																rel="noopener noreferrer"
																className="text-primary-600 dark:text-primary-400 hover:text-primary-500 font-medium"
															>
																{info.value}
															</a>
														) : (
															<p className="text-gray-600 dark:text-gray-300 font-medium">
																{info.value}
															</p>
														)}
														{info.description && (
															<p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
																{info.description}
															</p>
														)}
													</div>
												</div>
											</CardContent>
										</Card>
									</motion.div>
								);
							})}
						</div>
					</div>

					{/* Contact Form */}
					<div className="lg:col-span-2">
						<motion.div
							initial={{ opacity: 0, x: 20 }}
							animate={{ opacity: 1, x: 0 }}
							transition={{ delay: 0.3 }}
						>
							<Card>
								<CardHeader>
									<CardTitle>{contactFormMeta.formTitle}</CardTitle>
									<p className="text-gray-600 dark:text-gray-300">
										Please fill out the form below to get in touch with us.
									</p>
								</CardHeader>
								<CardContent>
									{/* Submit Status Messages */}
									{submitStatus === 'success' && (
										<motion.div
											initial={{ opacity: 0, y: -10 }}
											animate={{ opacity: 1, y: 0 }}
											className="mb-6 p-4 bg-success-50 dark:bg-success-900/20 border border-success-200 dark:border-success-800 rounded-lg flex items-center"
										>
											<LucidIcon.CheckCircle className="h-5 w-5 text-success-600 mr-2" />
											<p className="text-success-800 dark:text-success-200">
												We Will Get Back to You Soon
											</p>
										</motion.div>
									)}

									{submitStatus === 'error' && (
										<motion.div
											initial={{ opacity: 0, y: -10 }}
											animate={{ opacity: 1, y: 0 }}
											className="mb-6 p-4 bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 rounded-lg flex items-center"
										>
											<LucidIcon.AlertCircle className="h-5 w-5 text-error-600 mr-2" />
											<p className="text-error-800 dark:text-error-200">
												{/* {pageData.errorMessage} */}
												There was an error submitting the form.
											</p>
										</motion.div>
									)}

									<form onSubmit={handleSubmit}>
										<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
											{ContactForm && ContactForm.length > 0 && ContactForm.filter(field => field.visible).map(field => renderField(field))}
										</div>

										<div className="mt-8">
											<Button
												type="submit"
												fullWidth
												isLoading={isSubmitting}
												disabled={isSubmitting}
												leftIcon={isSubmitting ? <LucidIcon.Loader2 className="h-5 w-5 animate-spin" /> : <LucidIcon.Send className="h-5 w-5" />}
											>
												{isSubmitting ? 'Sending...' : "Send Message"}
											</Button>
										</div>
									</form>
								</CardContent>
							</Card>
						</motion.div>
					</div>
				</div>
			</div>
		</div>
	);
};