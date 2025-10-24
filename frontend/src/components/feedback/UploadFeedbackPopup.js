import React, { useEffect, useCallback, useState } from 'react';
import { X, Loader2, CheckCircle, AlertCircle, MessageCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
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
    const next = {};
    (ContactForm || []).forEach((field) => {
      if (!field?.visible) return;
      next[field.name] = field.type === 'checkbox' ? false : '';
    });
    next.context = 'upload-feedback';
    if (attempt?._id) next.attemptId = attempt._id;
    setFormData(next);
    setErrors({});
    setStatus('idle');
  }, [open, ContactForm, attempt]);

  const validateField = useCallback((field, value) => {
    if (field.required && (!value || (typeof value === 'string' && !value.trim()))) return `${field.label} is required`;
    if (field.validation && value) {
      const { minLength, maxLength, pattern, min, max } = field.validation;
      if (minLength && String(value).length < minLength) return `${field.label} must be at least ${minLength} characters`;
      if (maxLength && String(value).length > maxLength) return `${field.label} must be no more than ${maxLength} characters`;
      if (pattern && !new RegExp(pattern).test(String(value))) {
        if (field.type === 'email') return 'Please enter a valid email';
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

    return (
      <div key={field._id} className="col-span-2">
        {field.type === 'textarea' ? (
          <>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {field.label}{field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <textarea
              name={field.name}
              value={value}
              onChange={(e) => handleInputChange(field, e.target.value)}
              placeholder={field.placeholder}
              rows={4}
              className={`w-full rounded-lg border shadow-sm p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-gray-800 dark:text-white ${
                error ? 'border-red-500 focus:ring-red-400' : 'border-gray-300 dark:border-gray-600'
              }`}
            />
            {error && <p className="mt-1 text-sm text-red-500 dark:text-red-400">{error}</p>}
          </>
        ) : (
          <Input
            label={field.label}
            type={field.type}
            name={field.name}
            value={value}
            onChange={(e) => handleInputChange(field, e.target.value)}
            placeholder={field.placeholder}
            error={errors[field.name]}
            leftIcon={Icon ? <Icon className="h-4 w-4 text-gray-400" /> : undefined}
            required={field.required}
            fullWidth
          />
        )}
      </div>
    );
  };

  const onSubmit = async (e) => {
    e?.preventDefault?.();
    if (status === 'sending') return;

    const newErrors = {};
    (ContactForm || []).filter(f => f.visible).forEach(f => {
      const error = validateField(f, formData[f.name]);
      if (error) newErrors[f.name] = error;
    });
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
      setStatus('sending');
      const payload = { ...formData, userId: user?._id ?? '', page: window.location.pathname };
      await handleSubmitContactQuery(payload);
      setStatus('success');
      toast('success', 'Thanks for your feedback!');
      setTimeout(() => onClose?.('submitted'), 900);
    } catch {
      setStatus('error');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center"
        >
          <div className="absolute inset-0 bg-black/40" onClick={() => onClose?.('dismiss')} />
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="relative w-full sm:max-w-lg mx-4 bg-white dark:bg-gray-900 rounded-2xl shadow-xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b dark:border-gray-700">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{contactFormMeta?.formTitle || 'Share your feedback'}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{contactFormMeta?.subtitle || 'Help us improve your upload experience.'}</p>
              </div>
              <button onClick={() => onClose?.('dismiss')} className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800">
                <X className="h-5 w-5 text-gray-700 dark:text-gray-300" />
              </button>
            </div>

            {/* Feedback messages */}
            {status === 'success' && (
              <div className="flex items-center gap-2 p-4 text-green-800 dark:text-green-200 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                <CheckCircle className="w-5 h-5" />
                We will review your feedback. Thank you!
              </div>
            )}
            {status === 'error' && (
              <div className="flex items-center gap-2 p-4 text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                <AlertCircle className="w-5 h-5" />
                Failed to send feedback. Please try again.
              </div>
            )}

            {/* Form */}
            <form onSubmit={onSubmit} className="px-6 py-5">
              <div className="grid grid-cols-2 gap-4">
                {(ContactForm || []).filter(f => f.visible).map(renderField)}
              </div>
              <div className="mt-6 flex justify-end gap-3 border-t pt-4 dark:border-gray-700">
                <button type="button" onClick={() => onClose?.('dismiss')} className="px-4 py-2 rounded-lg border bg-white hover:bg-gray-50 dark:bg-gray-800 dark:hover:bg-gray-700">
                  Not now
                </button>
                <button type="submit" disabled={status === 'sending'} className="px-4 py-2 rounded-lg bg-indigo-600 text-white disabled:opacity-50 inline-flex items-center">
                  {status === 'sending' && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {status === 'sending' ? 'Sending...' : 'Send feedback'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
