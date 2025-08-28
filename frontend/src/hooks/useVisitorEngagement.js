import { useEffect } from 'react';
import { getOrCreateVisitorId, BASE_URL, inProduction } from '../config';
import { useAuth } from '../contexts/AuthContext';
import logger from '../utils/logger.utils';

export const useVisitorEngagement = () => {
    const{user} = useAuth();

    useEffect(() => {
		if(!inProduction) return;
		logger.log("Tracking visitor engagement!");
		try {
			const visitorId = getOrCreateVisitorId();
			fetch(`${BASE_URL}/engagement/track`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ visitorId, userId: user?._id || null })
			});
		} catch (error) {
			logger.error("Error tracking engagement:", error);
		}
    }, [user]);
};