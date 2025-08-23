import { useEffect, useState } from 'react'
import { motion } from 'framer-motion';
import { Download, FileUp,Share2 } from 'lucide-react';
import { Button } from '../ui/Button';
const RecentUploadsWithActions = ({file,index,onCopy,onSelect,selectedFiles}) => {
	const[expirationText,setExpirationText] = useState('');
	const VisiteDownloadPage = ()=>{
		window.open(`/d/${file.fileId}`);
	}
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
			className={`flex items-center ${selectedFiles.includes(file.fileId) ? 'border-blue-500 border-[0.5px] dark:border-blue-800' : ''} justify-between p-3 hover:cursor-pointer bg-gray-50 dark:bg-gray-800 rounded-lg`}
			onClick={()=> {onSelect?.(file.fileId)}}
		>
			<div className="flex flex-1 items-center">
				<FileUp className="h-5 w-5 text-gray-500 dark:text-gray-400 mr-3" />
				<div>
					<p className="text-sm font-medium text-gray-900 dark:text-white">
						{file?.filename}
					</p>
					<p className="text-xs text-gray-500 dark:text-gray-400">
						{new Date(file?.createdAt).toLocaleString()}
					</p>
					<p className="text-xs text-gray-500 dark:text-gray-400">
						{expirationText}
					</p>
				</div>
			</div>
			<div className='gap-3 flex'>
				<Button 
					onClick = {(e)=> (e.stopPropagation(),onCopy(file?.fileId))}
					variant="outline" size="sm" leftIcon={<Share2 className="h-4 w-full flex" />}>
					Share
				</Button>
				<Button 
					onClick = {(e)=> (e.stopPropagation(),VisiteDownloadPage())}
					variant="outline" size="sm" leftIcon={<Download className="h-4 w-full flex" />}>
					Download
				</Button>
			</div>
		</motion.div>
	)
}

export default RecentUploadsWithActions
