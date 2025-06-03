import { useEffect, useState } from 'react'
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Upload } from 'lucide-react';
const RecentUploadsData = ({file,index}) => {
	const[expirationText,setExpirationText] = useState('');
	const navigate = useNavigate();
	useEffect(() => {
		if (!file?.expiresAt) return;

		const updateCountdown = () => {
			const now = new Date();
			const expiry = new Date(file.expiresAt);
			const diffMs = expiry - now;

			if (diffMs <= 0) {
				setExpirationText("Expired");
				return;
			}

			const totalSeconds = Math.floor(diffMs / 1000);
			const days = Math.floor(totalSeconds / (60 * 60 * 24));
			const hours = Math.floor((totalSeconds % (60 * 60 * 24)) / (60 * 60));
			const minutes = Math.floor((totalSeconds % (60 * 60)) / 60);
			const seconds = totalSeconds % 60;

			let text = "Expires in ";
			if (days > 0) text += `${days} day${days > 1 ? 's' : ''} `;
			if (hours > 0 || days > 0) text += `${hours} hour${hours !== 1 ? 's' : ''} `;
			if (minutes > 0 || hours > 0 || days > 0) text += `${minutes} minute${minutes !== 1 ? 's' : ''} `;
			text += `${seconds} second${seconds !== 1 ? 's' : ''}`;

			setExpirationText(text.trim());
		};

		updateCountdown(); // Run immediately on mount
		const interval = setInterval(updateCountdown, 1000);

		return () => clearInterval(interval);
	}, [file?.expiresAt]);
	return (
		<motion.div
			initial={{ opacity: 0, x: -20 }}
			animate={{ opacity: 1, x: 0 }}
			transition={{ duration: 0.3, delay: index * 0.1 }}
			className="flex items-center justify-between hover:bg-white"
			onClick={()=> navigate(`/share/${file.fileId}`)}
		>
			<div className="flex items-center">
				<Upload className="h-4 w-4 text-gray-400 mr-2" />
				<span className="text-sm text-gray-900 dark:text-white">
					{file.filename}
				</span>
			</div>
			<div className='flex flex-col gap-1 items-start justify-start'>
				<span className="text-xs text-gray-500 dark:text-gray-400">
					{new Date(file.createdAt).toLocaleDateString()}
				</span>
				<span className="text-xs text-gray-500 dark:text-gray-400">
					{expirationText}
				</span>
			</div>
		</motion.div>
	)
}

export default RecentUploadsData
