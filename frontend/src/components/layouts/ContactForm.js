import React, { useState } from 'react';

const ContactForm = () => {
	const [form, setForm] = useState({ name: '', email: '', message: '' });

	const handleChange = e => {
		const { name, value } = e.target;
		setForm(prev => ({ ...prev, [name]: value }));
	};

	const handleSubmit = e => {
		e.preventDefault();
		alert('Message sent!');
		setForm({ name: '', email: '', message: '' });
	};

	return (
		<form onSubmit={handleSubmit} className="space-y-4">
		<input
			className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded px-4 py-3 focus:outline-none focus:ring-2 focus:ring-accent-500"
			type="text"
			name="name"
			placeholder="Your Name"
			value={form.name}
			onChange={handleChange}
			required
		/>
		<input
			className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded px-4 py-3 focus:outline-none focus:ring-2 focus:ring-accent-500"
			type="email"
			name="email"
			placeholder="Your Email"
			value={form.email}
			onChange={handleChange}
			required
		/>
		<textarea
			className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded px-4 py-3 focus:outline-none focus:ring-2 focus:ring-accent-500"
			name="message"
			placeholder="Your Message"
			rows="5"
			value={form.message}
			onChange={handleChange}
			required
		/>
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
