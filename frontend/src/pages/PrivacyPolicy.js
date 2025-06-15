import React from 'react';

const PrivacyPolicy = () => (
	<div className="max-w-4xl mx-auto p-6">
		<h1 className="text-3xl font-bold mb-4">Privacy Policy</h1>
		<p className="mb-2">
		Your privacy matters to us. BeamDrop is committed to protecting your personal data.
		</p>
		<ul className="list-disc list-inside space-y-2">
		<li>We collect only the data necessary for functionality and analytics.</li>
		<li>All uploaded files are encrypted during transfer and storage.</li>
		<li>We never sell or share your data with third parties without consent.</li>
		<li>Anonymous sharing does not require login or account creation.</li>
		<li>You can request deletion of your files or account at any time.</li>
		</ul>
		<p className="mt-4">
		Questions? Contact our privacy team at <a href="mailto:privacy@beamdrop.io" className="text-blue-600">privacy@beamdrop.io</a>.
		</p>
	</div>
);

export default PrivacyPolicy;
