import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '../ui/Button';
import { ChevronUp, Clock, Shield, Lock } from 'lucide-react';
import ToggleSwitch from './ToggleSwitch';
import { Input } from '../ui/Input';

const AdvancedToggleSection = ({
	showAdvanced,
	setShowAdvanced,
	unlockTime,
	setUnlockTime,
	isLocked,
	setIsLocked,
	isEncrypted,
	toggleEncryption,
	password,
	setPassword,
	deleteAfterDownload,
	setDeleteAfterDownload,
	deleteAfterFirstView,
	setDeleteAfterFirstView,
	maxAccesses,
	setMaxAccesses,
	autoExtend,
	setAutoExtend,
	autoExtendThreshold,
	setAutoExtendThreshold,
	autoExtendBy,
	setAutoExtendBy,
	inactivityDays,
	setInactivityDays,
	requiredAccess,
	setRequiredAccess,
	user,
	Setting,
}) => (
	<div className={`${!user ? 'pointer-events-none opacity-0' : ''}`}>
		<div className="mb-5 text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1">
			<Button
				variant="outline"
				size="sm"
				className="flex items-center gap-2 justify-between w-full rounded-full px-4 shadow-sm transition-all hover:shadow-md"
				onClick={() => setShowAdvanced(!showAdvanced)}
			>
				<ChevronUp className={`h-4 w-4 transition-transform duration-300 ${showAdvanced ? 'rotate-180' : ''}`} />
				<span>{showAdvanced ? 'Hide Advanced Options' : 'Show Advanced Options'}</span>
			</Button>
		</div>
		<AnimatePresence>
		{showAdvanced && (
			<motion.div
			key="advanced-options"
			initial={{ opacity: 0, height: 0, y: -10 }}
			animate={{ opacity: 1, height: 'auto', y: 0 }}
			exit={{ opacity: 0, height: 0, y: -10 }}
			transition={{ duration: 0.3, ease: 'easeInOut' }}
			className="mt-6 border-t border-gray-200 dark:border-gray-700 pt-6 space-y-4"
			>
			<h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Smart Expiry & Ephemeral</h3>
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
				<ToggleSwitch
					value={deleteAfterDownload}
					onChange={() => setDeleteAfterDownload(v => !v)}
					disabled={!user}
					label="Delete After Download"
				/>
				<ToggleSwitch
				value={deleteAfterFirstView}
				onChange={() => setDeleteAfterFirstView(v => !v)}
				disabled={!user}
				label="Delete After First View"
				/>
				<ToggleSwitch
				value={requiredAccess}
				onChange={() => setRequiredAccess(v => !v)}
				disabled={!user}
				label="Required Access"
				/>
				<div>
				<label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Max Accesses (Total)</label>
				<Input disabled={!user} type="number" min="1" value={maxAccesses} onChange={e => setMaxAccesses(e.target.value)} placeholder="e.g. 10" />
				</div>
				<div>
				<label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Inactivity Days</label>
				<Input disabled={!user} type="number" min="1" value={inactivityDays} onChange={e => setInactivityDays(e.target.value)} placeholder="e.g. 7" />
				</div>
				<div>
				<label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Auto Extend Threshold</label>
				<Input disabled={!user} type="number" min="1" value={autoExtendThreshold} onChange={e => setAutoExtendThreshold(e.target.value)} placeholder="e.g. 7" />
				</div>
				<div>
				<label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Auto Extend By</label>
				<Input disabled={!user} type="number" min="1" value={autoExtendBy} onChange={e => setAutoExtendBy(e.target.value)} placeholder="e.g. 7" />
				</div>
				<ToggleSwitch
				value={autoExtend}
				onChange={() => setAutoExtend(v => !v)}
				disabled={!user}
				label="Auto Extend Near Expiry"
				/>
			</div>
			{/* Unlock Time */}
			<div>
				<div className="flex items-center mb-2">
				<ToggleSwitch
					value={isLocked}
					onChange={() => setIsLocked(!isLocked)}
					disabled={!user}
					label={
					<span className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-300">
						<Clock className="h-4 w-4 inline-block mr-1" />
						Set Unlock Time
					</span>
					}
				/>
				</div>
				{isLocked && (
				<div className="space-y-1">
					<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
					<Clock className="h-4 w-4 inline-block mr-1" />
					Unlock Time
					</label>
					<div className="relative">
					<span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
						<Clock className="h-5 w-5 text-gray-400 dark:text-gray-500" />
					</span>
					<Input
						type="datetime-local"
						value={unlockTime}
						onChange={e => setUnlockTime(e.target.value)}
						className="pl-10 block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
					/>
					</div>
				</div>
				)}
			</div>
			{/* Encryption */}
			<div>
				<div className="flex items-center mb-2">
				<ToggleSwitch
					value={isEncrypted}
					onChange={toggleEncryption}
					disabled={!user}
					label={
					<span className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-300">
						<Shield className="h-4 w-4 inline-block mr-1" />
						Enable Encryption
					</span>
					}
				/>
				</div>
				{isEncrypted && (
				<div className="space-y-1">
					<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
					<Shield className="h-4 w-4 inline-block mr-1" />
					Encryption Password
					</label>
					<div className="relative">
					<Input
						disabled={!user}
						type="text"
						value={password}
						onChange={e => setPassword(e.target.value)}
						placeholder="Password for encryption"
						leftIcon={<Lock className="h-4 w-4" />}
						className="pl-10 block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
					/>
					</div>
				</div>
				)}
			</div>
			</motion.div>
		)}
		</AnimatePresence>
	</div>
);

export default AdvancedToggleSection;