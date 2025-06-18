import React from 'react';
import ContactForm from '../components/layouts/ContactForm';

const ContactUs = () => (
	<div className="max-w-3xl mx-auto px-6 py-12 text-gray-800 dark:text-gray-100 font-sans">
		<h1 className="text-4xl font-bold text-secondary-600 dark:text-secondary-400 mb-4">Contact Us</h1>
		<p className="mb-6 text-lg">
			We'd love to hear from you. Fill out the form or email us directly at{' '}
			<a href="mailto:support@beamdrop.io" className="text-accent-500 underline">support@beamdrop.io</a>.
		</p>
		<ContactForm />
	</div>
);

export default ContactUs;
