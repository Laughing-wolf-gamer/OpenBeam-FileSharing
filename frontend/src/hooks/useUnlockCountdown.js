import { useEffect, useState } from "react";

/* 🔄 Reusable hook for countdowns */
export const useUnlockCountdown = (unlockTime) => {
	const [isUnlocked, setIsUnlocked] = useState(false);
	const [unlockCountdown, setUnlockCountdown] = useState("");

	useEffect(() => {
		if (!unlockTime) return;
			const unlockDate = new Date(unlockTime);

			const updateCountdown = () => {
			const now = new Date();
			const diff = unlockDate - now;

			if (diff > 0) {
				const h = Math.floor(diff / (1000 * 60 * 60));
				const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
				const s = Math.floor((diff % (1000 * 60)) / 1000);
				setUnlockCountdown(`${h}h ${m}m ${s}s`);
				setIsUnlocked(false);
			} else {
				setUnlockCountdown("Unlocked!");
				setIsUnlocked(true);
			}
		};

		updateCountdown();
		const interval = setInterval(updateCountdown, 1000);
		return () => clearInterval(interval);
	}, [unlockTime]);

	return { isUnlocked, unlockCountdown };
};
