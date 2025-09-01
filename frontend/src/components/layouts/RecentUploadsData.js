import { useEffect, useState } from 'react'
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Upload } from 'lucide-react';
import { useExpirationCountdown } from '../../hooks/useExpirationCountdown';
import { getTimeAgo } from '../../config';
const RecentUploadsData = ({file,index}) => {
	const {expirationText} = useExpirationCountdown(file?.expiresAt);
	
	return (
		<motion.a
			initial={{ opacity: 0, x: -20 }}
			animate={{ opacity: 1, x: 0 }}
			transition={{ duration: 0.3, delay: index * 0.1 }}
			className="flex items-center justify-between hover:bg-white"
			href={`/share/${file.fileId}`}
			target='_blank'
		>
			<div className="flex items-center">
				<Upload className="h-4 w-4 text-gray-400 mr-2" />
				<span className="text-sm text-gray-900 dark:text-white">
					{file.filename}
				</span>
			</div>
			<div className='flex flex-col gap-1 items-start justify-start'>
				<span className="text-xs text-gray-500 dark:text-gray-400">
					{getTimeAgo(file.createdAt)}
				</span>
				<span className="text-xs text-gray-500 dark:text-gray-400">
					{expirationText}
				</span>
			</div>
		</motion.a>
	)
}

export default RecentUploadsData
