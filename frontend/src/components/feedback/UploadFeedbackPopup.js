import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { X, Loader2, CheckCircle, AlertCircle, MessageCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastingContext';
import { Input } from '../ui/Input';

const getIcon = (iconName) => {
  const icons = { MessageCircle };
  return icons[iconName] || MessageCircle;
};

export default function UploadFeedbackPopup({ open, onClose, attempt }) {
  const { user } = useAuth();
  const { contactFormMeta, ContactForm, handleSubmitContactQuery } = useData();
  const { toast } = useToast();

  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | success | error

  useEffect(() => {
    if (!open) return;
    // Initialize/reset form values from ContactForm definition
    const next = {};
    (ContactForm || []).forEach((field) => {
      if (!field?.visible) return;
      if (field.type === 'checkbox') next[field.name] = false;
      else next[field.name] = '';
    });
    // Add upload context (hidden fields can be defined in your ContactForm if desired)
    next.context = 'upload-feedback';
    if (attempt?._id) next.attemptId = attempt._id;
    setFormData(next);
    setErrors({});
    setStatus('idle');
  }, [open, ContactForm, attempt]);

  const validateField = useCallback((field, value) => {
    if (field.required && (!value || (typeof value === 'string' && !value.trim()))) {
      return `${field.label} is required`;
    }
    if (field.validation && value) {
      const { minLength, maxLength, pattern, min, max } = field.validation;
      if (minLength && String(value).length < minLength) return `${field.label} must be at least ${minLength} characters`;
      if (maxLength && String(value).length > maxLength) return `${field.label} must be no more than ${maxLength} characters`;
      if (pattern && !new RegExp(pattern).test(String(value))) {
        if (field.type === 'email') return 'Please enter a valid email address';
        if (field.type === 'url') return 'Please enter a valid URL';
        if (field.type === 'tel') return 'Please enter a valid phone number';
        return `${field.label} format is invalid`;
      }
      if (field.type === 'number') {
        const numValue = Number(value);
        if (min !== undefined && numValue < min) return `${field.label} must be at least ${min}`;
        if (max !== undefined && numValue > max) return `${field.label} must be no more than ${max}`;
      }
    }
    return '';
  }, []);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field.name]: value }));
    if (errors[field.name]) setErrors((prev) => ({ ...prev, [field.name]: '' }));
  };

  const renderField = (field) => {
    const error = errors[field.name];
    const value = formData[field.name];
    const Icon = field.icon ? getIcon(field.icon) : null;

    switch (field.type) {
      case 'textarea':
        return (
          <div key={field._id} className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {field.label}{field.required && <span className="text-error-500 ml-1">*</span>}
            </label>
            <div className="relative">
              <textarea
                name={field.name}
                value={value}
                onChange={(e) => handleInputChange(field, e.target.value)}
                placeholder={field.placeholder}
                rows={4}
                className={`w-full rounded-md border shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white ${
                  error ? 'border-error-600 focus:ring-error-500 focus:border-error-500' : 'border-gray-300 dark:border-gray-600'
                } ${Icon ? 'pl-10' : 'pl-4'} pr-4 py-2`}
              />
              {Icon && (
                <div className="absolute inset-y-0 left-0 pl-3 flex items-start pt-3 pointer-events-none">
                  <Icon className="h-4 w-4 text-gray-400" />
                </div>
              )}
            </div>
            {error && <p className="mt-1 text-sm text-error-600 dark:text-error-400">{error}</p>}
          </div>
        );
      case 'select':
        return (
          <div key={field._id} className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {field.label}{field.required && <span className="text-error-500 ml-1">*</span>}
            </label>
            <div className="relative">
              <select
                name={field.name}
                value={value}
                onChange={(e) => handleInputChange(field, e.target.value)}
                className={`w-full rounded-md border shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white ${
                  error ? 'border-error-600 focus:ring-error-500 focus:border-error-500' : 'border-gray-300 dark:border-gray-600'
                } ${Icon ? 'pl-10' : 'pl-4'} pr-4 py-2`}
              >
                <option value="">Select Option</option>
                {field.options?.map((option, i) => (
                  <option key={i} value={option}>{option}</option>
                ))}
              </select>
              {Icon && (
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Icon className="h-4 w-4 text-gray-400" />
                </div>
              )}
            </div>
            {error && <p className="mt-1 text-sm text-error-600 dark:text-error-400">{error}</p>}
          </div>
        );
      case 'radio':
        return (
          <div key={field._id} className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {field.label}{field.required && <span className="text-error-500 ml-1">*</span>}
            </label>
            <div className="space-y-2">
              {field.options?.map((option) => (
                <label key={option.value} className="flex items-center">
                  <input
                    type="radio"
                    name={field.name}
                    value={option.value}
                    checked={value === option.value}
                    onChange={(e) => handleInputChange(field, e.target.value)}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300"
                  />
                  <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">{option.label}</span>
                </label>
              ))}
            </div>
            {error && <p className="mt-1 text-sm text-error-600 dark:text-error-400">{error}</p>}
          </div>
        );
      case 'checkbox':
        return (
          <div key={field._id} className="col-span-2">
            <label className="flex items-center">
              <input
                type="checkbox"
                name={field.name}
                checked={!!value}
                onChange={(e) => handleInputChange(field, e.target.checked)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                {field.label}{field.required && <span className="text-error-500 ml-1">*</span>}
              </span>
            </label>
            {error && <p className="mt-1 text-sm text-error-600 dark:text-error-400">{error}</p>}
          </div>
        );
      case 'file':
        return (
          <div key={field._id} className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {field.label}{field.required && <span className="text-error-500 ml-1">*</span>}
            </label>
            <input
              type="file"
              name={field.name}
              onChange={(e) => handleInputChange(field, e.target.files?.[0])}
              className={`w-full rounded-md border shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white ${
                error ? 'border-error-600 focus:ring-error-500 focus:border-error-500' : 'border-gray-300 dark:border-gray-600'
              } px-4 py-2`}
            />
            {error && <p className="mt-1 text-sm text-error-600 dark:text-error-400">{error}</p>}
          </div>
        );
      default:
        return (
          <div key={field._id} className="col-span-2">
            <Input
              label={field.label}
              type={field.type}
              name={field.name}
              value={value}
              onChange={(e) => handleInputChange(field, e.target.value)}
              placeholder={field.placeholder}
              error={errors[field.name]}
              leftIcon={Icon ? <Icon className="h-4 w-4" /> : undefined}
              required={field.required}
              fullWidth
            />
          </div>
        );
    }
  };

  const onSubmit = async (e) => {
    e?.preventDefault?.();
    if (status === 'sending') return;

    // Validate all visible fields
    const newErrors = {};
    (ContactForm || []).filter((f) => f.visible).forEach((field) => {
      const error = validateField(field, formData[field.name]);
      if (error) newErrors[field.name] = error;
    });
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
      setStatus('sending');
      const payload = {
        ...formData,
        userId: user?._id ?? '',
        page: window.location.pathname,
      };
      await handleSubmitContactQuery(payload);
      setStatus('success');
      toast('success', 'Thanks for your feedback!');
      // Auto-close after a short delay
      setTimeout(() => onClose?.('submitted'), 900);
    } catch (err) {
      setStatus('error');
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={() => onClose?.('dismiss')} />
      <div className="absolute inset-x-0 bottom-0 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 w-full sm:max-w-xl">
        <div className="mx-2 sm:mx-0 rounded-xl bg-white dark:bg-gray-900 shadow-lg border">
          <div className="px-5 py-4 border-b flex items-center justify-between">
            <div>
              <div className="text-base font-semibold text-gray-900 dark:text-white">
                {contactFormMeta?.formTitle || 'Share your feedback'}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {contactFormMeta?.subtitle || 'Help us improve your upload experience.'}
              </div>
            </div>
            <button
              onClick={() => onClose?.('dismiss')}
              className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
              aria-label="Close feedback"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {status === 'success' && (
            <div className="mx-5 mt-4 p-3 rounded-md bg-success-50 dark:bg-success-900/20 border border-success-200 dark:border-success-800 flex items-center text-success-800 dark:text-success-200">
              <CheckCircle className="h-5 w-5 mr-2" />
              We will review your feedback. Thank you!
            </div>
          )}
          {status === 'error' && (
            <div className="mx-5 mt-4 p-3 rounded-md bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 flex items-center text-error-800 dark:text-error-200">
              <AlertCircle className="h-5 w-5 mr-2" />
              Failed to send feedback. Please try again.
            </div>
          )}

          <form onSubmit={onSubmit} className="px-5 py-4">
            <div className="grid grid-cols-2 gap-4">
              {(ContactForm || []).filter((f) => f.visible).map(renderField)}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2 px-0 pb-2">
              <button type="button" onClick={() => onClose?.('dismiss')} className="px-3 py-2 text-sm rounded-md border bg-white hover:bg-gray-50">
                Not now
              </button>
              <button
                type="submit"
                disabled={status === 'sending'}
                className="px-3 py-2 text-sm rounded-md bg-indigo-600 text-white disabled:opacity-50 inline-flex items-center"
              >
                {status === 'sending' ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                {status === 'sending' ? 'Sending...' : 'Send feedback'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}