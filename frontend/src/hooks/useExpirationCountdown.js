import { useEffect, useState } from "react";

export const useExpirationCountdown = (expiresAt) => {
	const [expirationText, setExpirationText] = useState("");

	useEffect(() => {
		if (!expiresAt) return;
		const expiry = new Date(expiresAt);

		const updateCountdown = () => {
			const now = new Date();
			const diffMs = expiry - now;

			if (diffMs <= 0) {
				setExpirationText("Expired");
				return;
			}

			const totalSeconds = Math.floor(diffMs / 1000);
			const d = Math.floor(totalSeconds / (60 * 60 * 24));
			const h = Math.floor((totalSeconds % (60 * 60 * 24)) / (60 * 60));
			const m = Math.floor((totalSeconds % (60 * 60)) / 60);
			const s = totalSeconds % 60;

			let text = "Expires in ";
			if (d > 0) text += `${d}d `;
			if (h > 0 || d > 0) text += `${h}h `;
			if (m > 0 || h > 0 || d > 0) text += `${m}m `;
			text += `${s}s`;

			setExpirationText(text.trim());
		};

		updateCountdown();
		const interval = setInterval(updateCountdown, 1000);
		return () => clearInterval(interval);
	}, [expiresAt]);

	return expirationText;
};