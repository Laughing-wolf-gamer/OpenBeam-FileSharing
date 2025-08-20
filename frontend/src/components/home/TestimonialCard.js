
import { motion } from 'framer-motion';
import { BarChart3, CheckCircle, Clock, Download, Edit3, Eye, FolderPlus, Globe, HardDrive, Lock, Palette, Plus, Quote, Save, Shield, Star, Trash2, Upload, Zap } from 'lucide-react';
import { memo } from 'react';
import { getInitials } from '../../config';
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


const TestimonialCard = ({ testimonial, index }) => (
	<motion.div
		whileHover={{ y: -5 }}
		initial={{ opacity: 0, y: 20 }}
		animate={{ opacity: 1, y: 0 }}
		transition={{ duration: 0.5, delay: index * 0.1 }}
		className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow-md p-6"
	>
		<div className="flex items-center mb-4">
			<div className="h-12 w-12 rounded-full bg-gradient-to-r from-purple-500 to-indigo-600 flex items-center justify-center text-white font-bold">
				{getInitials(testimonial.name)}
			</div>
			<div className="ml-4">
				<h4 className="text-lg font-bold text-gray-900 dark:text-white">{testimonial.name}</h4>
				<span className="text-gray-600 dark:text-gray-400">•</span>
				<span className="text-gray-600 dark:text-gray-400">{testimonial.role}</span>
				<span className="text-gray-600 dark:text-gray-400">•</span>
				<span className="text-gray-600 dark:text-gray-400">{testimonial.company}</span>
			</div>
		</div>
		<p className="text-gray-700 dark:text-gray-300">{testimonial.content}</p>
		<div className="mt-4 flex">
			{[...Array(testimonial.rating)].map((_, i) => <span key={i} className="text-yellow-400">★</span>)}
			{[...Array(5 - testimonial.rating)].map((_, i) => <span key={i} className="text-gray-300">★</span>)}
		</div>
	</motion.div>
);

export default TestimonialCard;