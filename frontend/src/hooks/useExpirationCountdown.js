import { useEffect, useRef, useState } from "react";

export const useExpirationCountdown = (expiresAt) => {
	const [expirationText, setExpirationText] = useState("");
	const lastTextRef = useRef("");
	const intervalRef = useRef(null); // ✅ define here

	useEffect(() => {
		if (!expiresAt) return;

		const expiry = new Date(expiresAt);

		const updateCountdown = () => {
			const now = new Date();
			const diffMs = expiry - now;

			let newText;

			if (diffMs <= 0) {
				newText = "Expired";
			} else {
				const totalSeconds = Math.floor(diffMs / 1000);

				const d = Math.floor(totalSeconds / 86400);
				const h = Math.floor((totalSeconds % 86400) / 3600);
				const m = Math.floor((totalSeconds % 3600) / 60);
				const s = totalSeconds % 60;

				let text = "Expires in ";

				if (d > 0) text += `${d}d `;
				if (h > 0 || d > 0) text += `${h}h `;
				if (m > 0 || h > 0 || d > 0) text += `${m}m `;
				text += `${s}s`;

				newText = text.trim();
			}

			if (lastTextRef.current !== newText) {
				lastTextRef.current = newText;
				setExpirationText(newText);
			}

			// ✅ safe now
			if (newText === "Expired" && intervalRef.current) {
				clearInterval(intervalRef.current);
			}
		};

		updateCountdown();

		intervalRef.current = setInterval(updateCountdown, 1000);

		return () => {
			if (intervalRef.current) clearInterval(intervalRef.current);
		};

	}, [expiresAt]);

	return expirationText;
};