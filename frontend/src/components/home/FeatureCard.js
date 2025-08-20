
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


// Memoized Feature Card
const FeatureCard = ({ feature, index }) => {
	const IconComponent = iconMap[feature.icon?.trim()] || null;
	return (
		<motion.div
			whileHover={{ y: -5 }}
			transition={{ duration: 0.3, delay: index * 0.1 }}
			className="pt-6 rounded-lg bg-gray-50 dark:bg-gray-900"
		>
			<div className="flow-root px-6 pb-8">
				<div className="-mt-6">
					<div>
						<span className="inline-flex items-center justify-center p-3 bg-primary-500 rounded-md shadow-lg">
							{IconComponent && <IconComponent className="h-6 w-6 text-white" aria-hidden="true" />}
						</span>
					</div>
					<h3 className="mt-8 text-lg font-medium text-gray-900 dark:text-white">{feature.title}</h3>
					<p className="mt-5 text-base text-gray-600 dark:text-gray-400">{feature.description}</p>
				</div>
			</div>
		</motion.div>
	);
};

export default FeatureCard;