import { useEffect } from 'react';
import { getOrCreateVisitorId, BASE_URL, inProduction } from '../config';
import { useAuth } from '../contexts/AuthContext';

export const useVisitorEngagement = () => {
    const{user} = useAuth();

    useEffect(() => {
		if(!inProduction) return;
		const visitorId = getOrCreateVisitorId();
		fetch(`${BASE_URL}/engagement/track`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ visitorId, userId: user?._id || null })
		});
    }, [user]);
};