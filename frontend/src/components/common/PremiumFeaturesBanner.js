import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';
import { ArrowRightIcon, LayersIcon, RefreshCcw, StarIcon } from 'lucide-react';

export const PremiumFeaturesBanner = ({ onUpgradeClick, className, variant = 'default', animated = true }) => {
	const features = [
		{
			icon: LayersIcon,
			title: 'Create Workspaces',
			description: 'Organize files into multiple workspaces for better management',
			key: 'workspace'
		},
		{
			icon: RefreshCcw,
			title: 'File Replace',
			description: 'Replace files while keeping the same shareable link',
			key: 'replace'
		},
		{
			icon: StarIcon,
			title: 'Advanced Lifecycle',
			description: 'Set custom expiration and advanced file management options',
			key: 'lifecycle'
		}
	];

	const bannerStyles = {
		default: 'bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 border border-purple-200 dark:border-purple-800',
		premium: 'bg-gradient-to-r from-yellow-50 to-amber-50 dark:from-yellow-900/20 dark:to-amber-900/20 border border-yellow-200 dark:border-yellow-800',
		dark: 'bg-gradient-to-r from-slate-800 to-slate-900 border border-slate-700'
	};

	const containerVariants = {
		hidden: { opacity: 0, y: 20 },
		visible: {
			opacity: 1,
			y: 0,
			transition: {
				duration: 0.5,
				staggerChildren: 0.1
			}
		}
	};

	const itemVariants = {
		hidden: { opacity: 0, y: 10 },
		visible: {
			opacity: 1,
			y: 0,
			transition: { duration: 0.3 }
		}
	};

	const MotionDiv = animated ? motion.div : 'div';
	const animationProps = animated ? {
		variants: containerVariants,
		initial: 'hidden',
		whileInView: 'visible',
		viewport: { once: true }
	} : {};

	return (
		<MotionDiv
			{...animationProps}
			className={cn(
				'rounded-2xl p-8 overflow-hidden',
				bannerStyles[variant],
				className
			)}
		>
			{/* Background decoration */}
			<div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-purple-300/30 to-blue-300/30 dark:from-purple-500/10 dark:to-blue-500/10 rounded-full -mr-20 -mt-20 pointer-events-none" />
			<div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-blue-300/30 to-purple-300/30 dark:from-blue-500/10 dark:to-purple-500/10 rounded-full -ml-16 -mb-16 pointer-events-none" />

			{/* Content */}
			<div className="relative z-10">
				{/* Header */}
				<motion.div
					variants={animated ? itemVariants : {}}
					className="mb-8"
				>
					<div className="flex items-center gap-2 mb-3">
						<StarIcon className="w-6 h-6 text-purple-600 dark:text-purple-400" />
						<h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
							Unlock Premium Features
						</h2>
					</div>
					<p className="text-gray-700 dark:text-gray-300 text-sm md:text-base">
						Upgrade to Premium and get access to powerful features that supercharge your file sharing
					</p>
				</motion.div>

				{/* Features Grid */}
				<div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
					{features.map((feature) => {
						const Icon = feature.icon;
						return (
							<motion.div
								key={feature.key}
								variants={animated ? itemVariants : {}}
								className="bg-white dark:bg-gray-800/50 rounded-lg p-4 backdrop-blur-sm border border-white/50 dark:border-gray-700/50"
							>
								<div className="flex items-start gap-3">
									<div className="flex-shrink-0 mt-1">
										<Icon className="w-5 h-5 text-purple-600 dark:text-purple-400" />
									</div>
									<div className="flex-1 min-w-0">
										<h3 className="font-semibold text-gray-900 dark:text-white text-sm">
											{feature.title}
										</h3>
										<p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
											{feature.description}
										</p>
									</div>
								</div>
							</motion.div>
						);
					})}
				</div>

				{/* CTA */}
				<motion.div
					variants={animated ? itemVariants : {}}
					className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center"
				>
					<div className="text-sm text-gray-700 dark:text-gray-300">
						<span className="font-medium text-gray-900 dark:text-white">Limited time offer:</span> Get 30% off on annual plans
					</div>
					<Button
						onClick={onUpgradeClick}
						variant="primary"
						size="lg"
						rightIcon={<ArrowRightIcon className="w-4 h-4" />}
						className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 shadow-lg hover:shadow-xl transition-all"
					>
						Upgrade Now
					</Button>
				</motion.div>
			</div>
		</MotionDiv>
	);
};

// Compact version for inline use
export const PremiumFeaturesCompact = ({ onUpgradeClick, feature, className }) => {
	const featureDetails = {
		workspace: {
			title: 'Workspace Creation',
			description: 'This feature requires a Premium subscription',
			emoji: '📁'
		},
		replace: {
			title: 'File Replace',
			description: 'Replace files while maintaining your shareable link',
			emoji: '🔄'
		},
		lifecycle: {
			title: 'Advanced File Lifecycle',
			description: 'Set custom expiration and advanced management options',
			emoji: '⏱️'
		}
	};

	const details = featureDetails[feature] || featureDetails.workspace;

	return (
		<div className={cn(
			'bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4',
			className
		)}>
			<div className="flex items-center justify-between gap-4">
				<div className="flex items-center gap-3">
					<span className="text-2xl">{details.emoji}</span>
					<div>
						<h3 className="font-semibold text-gray-900 dark:text-white">
							{details.title}
						</h3>
						<p className="text-sm text-gray-600 dark:text-gray-400">
							{details.description}
						</p>
					</div>
				</div>
				<Button
					onClick={onUpgradeClick}
					variant="primary"
					size="md"
					className="flex-shrink-0"
				>
					Upgrade
				</Button>
			</div>
		</div>
	);
};

// Inline badge for indicating premium features
export const PremiumBadge = ({ size = 'md', className }) => {
	const sizeClasses = {
		sm: 'text-xs px-2 py-1',
		md: 'text-sm px-3 py-1.5',
		lg: 'text-base px-4 py-2'
	};

	return (
		<span className={cn(
			'inline-flex items-center gap-1.5 bg-gradient-to-r from-purple-100 to-blue-100 dark:from-purple-900/40 dark:to-blue-900/40 text-purple-700 dark:text-purple-300 rounded-full font-medium border border-purple-200/50 dark:border-purple-700/50',
			sizeClasses[size],
			className
		)}>
			<StarIcon className="w-3.5 h-3.5" />
			<span>Premium</span>
		</span>
	);
};
