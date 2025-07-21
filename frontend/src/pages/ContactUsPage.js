import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Mail, 
  Phone, 
  MapPin, 
  Clock, 
  Send, 
  MessageCircle, 
  HelpCircle,
  Bug,
  Star,
  Building,
  User,
  Globe,
  CheckCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';

export const ContactUsPage = () => {
  const [pageData, setPageData] = useState(null);
  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState('idle');
  const [loading, setLoading] = useState(true);

  // Mock API call to fetch contact page configuration
  useEffect(() => {
    const fetchContactPageData = async () => {
      setLoading(true);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      const mockPageData = {
        title: 'Contact Us',
        subtitle: 'Get in Touch',
        description: 'Have questions about BeamDrop? We\'d love to hear from you. Send us a message and we\'ll respond as soon as possible.',
        formTitle: 'Send us a Message',
        formDescription: 'Fill out the form below and our team will get back to you within 24 hours.',
        submitButtonText: 'Send Message',
        successMessage: 'Thank you for your message! We\'ll get back to you within 24 hours.',
        errorMessage: 'Sorry, there was an error sending your message. Please try again.',
        fields: [
          {
            id: 'firstName',
            name: 'firstName',
            label: 'First Name',
            type: 'text',
            placeholder: 'Enter your first name',
            required: true,
            validation: {
              minLength: 2,
              maxLength: 50
            },
            icon: 'User',
            gridColumn: 'half',
            order: 1
          },
          {
            id: 'lastName',
            name: 'lastName',
            label: 'Last Name',
            type: 'text',
            placeholder: 'Enter your last name',
            required: true,
            validation: {
              minLength: 2,
              maxLength: 50
            },
            icon: 'User',
            gridColumn: 'half',
            order: 2
          },
          {
            id: 'email',
            name: 'email',
            label: 'Email Address',
            type: 'email',
            placeholder: 'Enter your email address',
            required: true,
            validation: {
              pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$'
            },
            icon: 'Mail',
            gridColumn: 'full',
            order: 3,
            helpText: 'We\'ll never share your email with anyone else.'
          },
          {
            id: 'phone',
            name: 'phone',
            label: 'Phone Number',
            type: 'tel',
            placeholder: 'Enter your phone number',
            required: false,
            validation: {
              pattern: '^[\\+]?[1-9][\\d]{0,15}$'
            },
            icon: 'Phone',
            gridColumn: 'full',
            order: 4,
            helpText: 'Optional - for urgent matters only'
          },
          {
            id: 'company',
            name: 'company',
            label: 'Company/Organization',
            type: 'text',
            placeholder: 'Enter your company name',
            required: false,
            validation: {
              maxLength: 100
            },
            icon: 'Building',
            gridColumn: 'full',
            order: 5
          },
          {
            id: 'subject',
            name: 'subject',
            label: 'Subject',
            type: 'select',
            placeholder: 'Select a subject',
            required: true,
            options: [
              { value: '', label: 'Select a subject' },
              { value: 'general', label: 'General Inquiry' },
              { value: 'support', label: 'Technical Support' },
              { value: 'billing', label: 'Billing Question' },
              { value: 'feature', label: 'Feature Request' },
              { value: 'bug', label: 'Bug Report' },
              { value: 'partnership', label: 'Partnership Opportunity' },
              { value: 'media', label: 'Media Inquiry' },
              { value: 'other', label: 'Other' }
            ],
            icon: 'MessageCircle',
            gridColumn: 'full',
            order: 6
          },
          {
            id: 'priority',
            name: 'priority',
            label: 'Priority Level',
            type: 'radio',
            required: true,
            options: [
              { value: 'low', label: 'Low - General question' },
              { value: 'medium', label: 'Medium - Need assistance' },
              { value: 'high', label: 'High - Urgent issue' },
              { value: 'critical', label: 'Critical - Service down' }
            ],
            gridColumn: 'full',
            order: 7
          },
          {
            id: 'message',
            name: 'message',
            label: 'Message',
            type: 'textarea',
            placeholder: 'Please describe your inquiry in detail...',
            required: true,
            validation: {
              minLength: 10,
              maxLength: 1000
            },
            icon: 'MessageCircle',
            gridColumn: 'full',
            order: 8,
            helpText: 'Please provide as much detail as possible to help us assist you better.'
          },
          {
            id: 'website',
            name: 'website',
            label: 'Website URL',
            type: 'url',
            placeholder: 'https://example.com',
            required: false,
            validation: {
              pattern: '^https?:\\/\\/.+'
            },
            icon: 'Globe',
            gridColumn: 'full',
            order: 9,
            helpText: 'If relevant to your inquiry'
          },
          {
            id: 'attachment',
            name: 'attachment',
            label: 'Attachment',
            type: 'file',
            required: false,
            gridColumn: 'full',
            order: 10,
            helpText: 'Upload screenshots or relevant files (max 10MB)'
          },
          {
            id: 'newsletter',
            name: 'newsletter',
            label: 'Subscribe to Newsletter',
            type: 'checkbox',
            required: false,
            gridColumn: 'full',
            order: 11,
            helpText: 'Get updates about new features and improvements'
          },
          {
            id: 'followUp',
            name: 'followUp',
            label: 'Preferred Follow-up Date',
            type: 'date',
            required: false,
            gridColumn: 'half',
            order: 12,
            helpText: 'When would you like us to follow up?'
          },
          {
            id: 'budget',
            name: 'budget',
            label: 'Budget Range (if applicable)',
            type: 'number',
            placeholder: '0',
            required: false,
            validation: {
              min: 0,
              max: 1000000
            },
            gridColumn: 'half',
            order: 13,
            helpText: 'For partnership or custom solution inquiries'
          }
        ],
        contactInfo: [
          {
            id: 'email',
            type: 'email',
            label: 'Email Us',
            value: 'support@beamdrop.com',
            icon: 'Mail',
            link: 'mailto:support@beamdrop.com',
            description: 'Send us an email anytime'
          },
          {
            id: 'phone',
            type: 'phone',
            label: 'Call Us',
            value: '+1 (555) 123-4567',
            icon: 'Phone',
            link: 'tel:+15551234567',
            description: 'Mon-Fri, 9AM-6PM EST'
          },
          {
            id: 'address',
            type: 'address',
            label: 'Visit Us',
            value: '123 Tech Street, San Francisco, CA 94105',
            icon: 'MapPin',
            description: 'Our headquarters'
          },
          {
            id: 'hours',
            type: 'hours',
            label: 'Business Hours',
            value: 'Monday - Friday: 9:00 AM - 6:00 PM EST',
            icon: 'Clock',
            description: 'We respond within 24 hours'
          }
        ]
      };

      setPageData(mockPageData);
      
      // Initialize form data with default values
      const initialFormData = {};
      mockPageData.fields.forEach(field => {
        if (field.type === 'checkbox') {
          initialFormData[field.name] = false;
        } else if (field.type === 'radio' && field.options) {
          initialFormData[field.name] = '';
        } else {
          initialFormData[field.name] = '';
        }
      });
      setFormData(initialFormData);
      
      setLoading(false);
    };

    fetchContactPageData();
  }, []);

  const getIcon = (iconName) => {
    const icons = {
      Mail,
      Phone,
      MapPin,
      Clock,
      User,
      Building,
      MessageCircle,
      Globe,
      HelpCircle,
      Bug,
      Star
    };
    return icons[iconName] || MessageCircle;
  };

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
    
    if (!pageData) return;

    // Validate all fields
    const newErrors = {};
    pageData.fields.forEach(field => {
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
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock success/error
      const success = Math.random() > 0.1; // 90% success rate
      
      if (success) {
        setSubmitStatus('success');
        // Reset form
        const resetFormData = {};
        pageData.fields.forEach(field => {
          if (field.type === 'checkbox') {
            resetFormData[field.name] = false;
          } else {
            resetFormData[field.name] = '';
          }
        });
        setFormData(resetFormData);
      } else {
        setSubmitStatus('error');
      }
    } catch (error) {
      setSubmitStatus('error');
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
          <div key={field.id} className={field.gridColumn === 'half' ? 'md:col-span-1' : 'md:col-span-2'}>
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
          <div key={field.id} className={field.gridColumn === 'half' ? 'md:col-span-1' : 'md:col-span-2'}>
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
                {field.options?.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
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
          <div key={field.id} className={field.gridColumn === 'half' ? 'md:col-span-1' : 'md:col-span-2'}>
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
          <div key={field.id} className={field.gridColumn === 'half' ? 'md:col-span-1' : 'md:col-span-2'}>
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
          <div key={field.id} className={field.gridColumn === 'half' ? 'md:col-span-1' : 'md:col-span-2'}>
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
          <div key={field.id} className={field.gridColumn === 'half' ? 'md:col-span-1' : 'md:col-span-2'}>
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!pageData) {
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
    <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center mb-12">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl font-bold text-gray-900 dark:text-white sm:text-5xl"
        >
          {pageData.title}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mt-4 text-xl text-gray-600 dark:text-gray-300"
        >
          {pageData.subtitle}
        </motion.p>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-2 text-lg text-gray-500 dark:text-gray-400 max-w-3xl mx-auto"
        >
          {pageData.description}
        </motion.p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Contact Information */}
        <div className="lg:col-span-1">
          <div className="space-y-6">
            {pageData.contactInfo.map((info, index) => {
              const Icon = getIcon(info.icon);
              return (
                <motion.div
                  key={info.id}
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
                <CardTitle>{pageData.formTitle}</CardTitle>
                <p className="text-gray-600 dark:text-gray-300">
                  {pageData.formDescription}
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
                    <CheckCircle className="h-5 w-5 text-success-600 mr-2" />
                    <p className="text-success-800 dark:text-success-200">
                      {pageData.successMessage}
                    </p>
                  </motion.div>
                )}

                {submitStatus === 'error' && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-6 p-4 bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 rounded-lg flex items-center"
                  >
                    <AlertCircle className="h-5 w-5 text-error-600 mr-2" />
                    <p className="text-error-800 dark:text-error-200">
                      {pageData.errorMessage}
                    </p>
                  </motion.div>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {pageData.fields
                      .sort((a, b) => a.order - b.order)
                      .map(field => renderField(field))}
                  </div>

                  <div className="mt-8">
                    <Button
                      type="submit"
                      fullWidth
                      isLoading={isSubmitting}
                      disabled={isSubmitting}
                      leftIcon={isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                    >
                      {isSubmitting ? 'Sending...' : pageData.submitButtonText}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
};