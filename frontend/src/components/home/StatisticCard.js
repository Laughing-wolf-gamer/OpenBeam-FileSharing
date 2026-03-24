
import { motion } from 'framer-motion';
import { BarChart3, CheckCircle, Clock, Download, Edit3, Eye, FolderPlus, Globe, HardDrive, Lock, Palette, Plus, Quote, Save, Shield, Star, Trash2, Upload, Zap } from 'lucide-react';
import { memo } from 'react';
const iconMap = {
	Star,
	Upload, 
	Lock, 
	Shield, 
	Zap, 
	Clock, 
	CheckCircle, 
	BarChart3, 
	HardDrive, 
	Palette, 
	FolderPlus, 
	Download,
	Globe,
	Edit3,
	Eye,
	Quote,
	Save,
	Plus,
	Trash2,
};


const StatisticCard = ({ stat, index }) => {
	const IconComponent = iconMap[stat.icon?.trim()] || null;
	return (
		<motion.div
			initial={{ opacity: 0, y: 20 }}
			whileInView={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.5, delay: index * 0.1 }}
			viewport={{ once: true }}
			className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow p-6 text-center w-full sm:w-1/2 lg:w-1/4"
		>
			{IconComponent && (
				<div className="flex justify-center mb-4">
					<IconComponent className="h-8 w-8 text-primary-600 dark:text-primary-400" />
				</div>
			)}
			<p className="text-3xl font-bold text-gray-900 dark:text-white">{stat.value}</p>
			<p className="mt-1 text-lg font-medium text-gray-600 dark:text-gray-300">{stat.label}</p>
			{stat.description && <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{stat.description}</p>}
		</motion.div>
	);
};

export default StatisticCard;