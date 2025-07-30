// app.config.js
import 'dotenv/config';

export default {
	expo: {
		name: 'beamDrop',
		slug: 'beam-drop',
		version: '1.0.0',
		orientation: 'portrait',
		scheme: 'beamdrop',
		extra: {
			apiBaseUrl: process.env.API_BASE_URL,
			NODE_ENV: process.env.NODE_ENV,

			eas: {
				projectId: 'ca0b7dbb-dc11-4bbe-a984-1397acfaaf43', // 👈 add this
			},
		},
		runtimeVersion: {
			policy: 'sdkVersion',
		},
	},
};
