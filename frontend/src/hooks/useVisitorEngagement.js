import { useEffect } from 'react';
import { getOrCreateVisitorId, BASE_URL, inProduction } from '../config';
import { useAuth } from '../contexts/AuthContext';
import logger from '../utils/logger.utils';

export const useVisitorEngagement = () => {
    const { user } = useAuth();

    useEffect(() => {
        if (!inProduction) return;
        logger.log("Tracking visitor engagement!");

        try {
            const visitorId = getOrCreateVisitorId();

            // Collect analytics data
            const payload = {
                visitorId,
                userId: user?._id || null,
                url: window.location.href,
                referrer: document.referrer || null,
                userAgent: navigator.userAgent,
                language: navigator.language,
                platform: navigator.platform,
                screen: {
                    width: window.screen.width,
                    height: window.screen.height
                },
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                timestamp: new Date().toISOString()
            };

            // Optionally fetch country via IP geolocation API
            fetch("https://ipapi.co/json/")
                .then(res => res.json())
                .then(geo => {
                    payload.country = geo.country_name;
                    payload.city = geo.city;
                    payload.region = geo.region;
                    payload.ip = geo.ip;

                    // Send enriched payload
                    sendAnalytics(payload);
                })
                .catch(() => {
                    // Send fallback payload if geolocation fails
                    sendAnalytics(payload);
                });

        } catch (error) {
            logger.error("Error tracking engagement:", error);
        }
    }, [user]);
};

// Helper function to send analytics
const sendAnalytics = async (payload) => {
    try {
        await fetch(`${BASE_URL}/engagement/track`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
    } catch (err) {
        console.error("Analytics send failed:", err);
    }
};
