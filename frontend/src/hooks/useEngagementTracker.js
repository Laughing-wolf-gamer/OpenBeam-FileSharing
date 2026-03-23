import { useEffect, useRef } from "react";
import { isBrowser } from "../utils/browser";

function useEngagementTracker() {
	const startTime = useRef(Date.now());

	useEffect(() => {
		if(!isBrowser) return;
		// send custom event to GA4
		const sendEngagement = () => {
		const engagementTime = Math.round((Date.now() - startTime.current) / 1000);

		if (window.gtag) {
			window.gtag('event', 'engagement_time', {
				value: engagementTime, // duration in seconds
				event_category: 'user_engagement',
				event_label: 'session_duration',
			});
		}
		};

		// Send when user closes the tab or refreshes
		window.addEventListener("beforeunload", sendEngagement);
		// Optional: send periodic updates every 30s
		const interval = setInterval(sendEngagement, 30000);

		return () => {
		sendEngagement();
		clearInterval(interval);
		window.removeEventListener("beforeunload", sendEngagement);
		};
	}, []);
}

export default useEngagementTracker;
