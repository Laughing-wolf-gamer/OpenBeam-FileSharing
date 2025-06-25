// app.config.js
import 'dotenv/config';

export default {
    expo: {
        name: 'beamDrop',
        slug: 'beam-drop',
        version: '1.0.0',
        extra: {
            apiBaseUrl: process.env.API_BASE_URL,
            NODE_ENV:process.env.NODE_ENV,
        },
    },
};
