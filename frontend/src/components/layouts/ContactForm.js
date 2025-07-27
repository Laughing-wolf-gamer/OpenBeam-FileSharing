import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createNewSubmission, fetchContactUsFormData } from '../../store-slice/contact-management-slice';
import { useToast } from '../../contexts/ToastingContext';
import { useAuth } from '../../contexts/AuthContext';
import logger from '../../config/logger.utils';

const ContactForm = () => {
    const{user} = useAuth();
	const { ContactForm } = useSelector(state => state.contactUs);
	const { createCheckToast } = useToast();
	const dispatch = useDispatch();
    const [form,setForm] = useState({})
	const [visibleFields, setVisibleFields] = useState([]); // ✅ Initialized as empty object
    
	const handleChange = e => {
		const { name, value, type, checked } = e.target; // ✅ corrected
        switch(type){
            case "tel":
            case 'number':
                setForm(prev => ({ ...prev, [name]: parseInt(value) }));
                break;
            case 'select-one':
                setForm(prev => ({ ...prev, [name]: value }));
                break;
            case 'checkbox':
                setForm(prev => ({ ...prev, [name]: checked }));
                break;
            default:
                setForm(prev => ({ ...prev, [name]: value }));
                break;
        }
	};

	const handleSubmit = async(e) => {
        try {
            e.preventDefault();
            const userId = user?._id ?? '';
            await dispatch(createNewSubmission({ ...form, userId })).unwrap(); // ⬅️ ensure error can be caught
            createCheckToast('success', "Message Sent!");
            setForm({});
        } catch (error) {
            logger.error("Submission failed:", error);
		    createCheckToast('error', "Failed to send message. Please try again.");
        }
	};
    useEffect(()=>{
        if(ContactForm){
            setVisibleFields(ContactForm.filter(f => f.visible).sort((a, b) => a.order - b.order));
        }
    },[ContactForm])

	useEffect(() => {
		dispatch(fetchContactUsFormData());
	}, [dispatch]);
	return (
		<form onSubmit={handleSubmit} className="space-y-4">
			{visibleFields.map((field,index) => (
                <div key={index}>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        {field.label}
                        {field.required && <span className="text-red-500 ml-1">*</span>}
                    </label>
                    
                    {field.type === 'textarea' ? (
                        <textarea
                            value={form[field.name] ?? ''}
                            name={field.name}
                            onChange={handleChange}
                            rows={4}
                            placeholder={field.placeholder}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        />
                    ) : field.type === 'select' ? (
                        <select
                            value={form[field.name] ?? ''}
                            name={field.name}
                            onChange={handleChange}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        >
                            <option value="">{field.placeholder}</option>
                            {field.options?.map((option, idx) => (
                                <option key={idx} value={option}>{option}</option>
                            ))}
                        </select>
                    ) : field.type === 'checkbox' ? (
                        <div className="flex items-center">
                            <input
                                value={form[field.name] ?? ''}
                                onChange={handleChange}
                                name={field.name}
                                type="checkbox"
                                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                            />
                            <span className="ml-2 text-sm text-gray-700">{field.label}</span>
                        </div>
                    ) : (
                        <input
                            value={form[field.name] ?? ''}
                            onChange={handleChange}
                            name={field.name}
                            type={field.type}
                            placeholder={field.placeholder}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        />
                    )}
                </div>
            ))}
			<button
				className="bg-accent-600 text-white px-6 py-3 rounded hover:bg-accent-700 transition"
				type="submit"
			>
				Send Message
			</button>
		</form>
	);
};

export default ContactForm;
