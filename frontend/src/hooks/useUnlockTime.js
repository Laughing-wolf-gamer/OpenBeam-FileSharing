import { useEffect, useMemo, useState } from "react";

export const useUnlockTime = (downloadingFile,) => {
	
	const[unlockTime, setUnlockTime] = useState(null);
	const[unlockCountdown, setUnlockCountdown] = useState('');
	const[isUnlocked, setIsUnlocked] = useState(false);
	useEffect(() => {
		if (downloadingFile?.isLocked && downloadingFile?.unlockTime) {
			const unlockDate = new Date(downloadingFile.unlockTime);
			setUnlockTime(unlockDate);
			let intervalId;
			const updateCountdown = () => {
				const now = new Date();
				const diff = unlockDate.getTime() - now.getTime();

				if (diff > 0) {
					const hours = Math.floor(diff / (1000 * 60 * 60));
					const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
					const seconds = Math.floor((diff % (1000 * 60)) / 1000);

					setUnlockCountdown(`${hours}h ${minutes}m ${seconds}s`);
					setIsUnlocked(false);
				} else {
					setUnlockCountdown('Unlocked!');
					setIsUnlocked(true);
					clearInterval(intervalId);
				}
			};

			updateCountdown();
			intervalId = setInterval(updateCountdown, 1000);

			return () => clearInterval(intervalId);
		}
	}, [downloadingFile]);
	return { unlockTime, unlockCountdown, isUnlocked };
}