import React from 'react';

const TermsAndConditions = () => (
	<div className="max-w-4xl mx-auto px-6 py-12 text-gray-800 dark:text-gray-100 font-sans">
		<h1 className="text-4xl font-bold text-primary-600 dark:text-primary-400 mb-4">Terms & Conditions</h1>
		<p className="mb-4 text-lg">By using BeamDrop, you agree to the following terms:</p>
		<ul className="list-disc list-inside space-y-2 text-base">
			<li>You are solely responsible for files you upload and share.</li>
			<li>Uploading illegal, harmful, or copyrighted content is prohibited.</li>
			<li>Files shared without login may auto-expire after a set period (e.g., 7 days).</li>
			<li>We may restrict access to services if terms are violated.</li>
		</ul>
		<p className="mt-6">
			For legal inquiries, contact <a className="text-secondary-500 underline" href="mailto:legal@beamdrop.io">legal@beamdrop.io</a>.
		</p>
	</div>
);

export default TermsAndConditions;
