import React, { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui/Button';
import { useSettings } from '../../contexts/SettingContext';
import { useToast } from '../../contexts/ToastingContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { Upload, X,ChevronUp, Lock, Clock, Shield } from 'lucide-react';
import { Input } from '../ui/Input';
import { AnimatePresence, motion } from 'framer-motion';
import UploadButtonWithProgress from './UploadButtonWithProgress';
const AdvanceSettings = ({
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
	files,
	uploading,
	progresses,
	handleSubmit,

}) => {
	const [showAdvanced, setShowAdvanced] = useState(false);
	const { user } = useAuth();
	const navigate = useNavigate();
	const location = useLocation();
	return (
		<div className='relative'>
			{!user && (
				<div className="absolute inset-0 z-20 flex flex-col h-44 md:h-32 items-center justify-center bg-white/80 dark:bg-gray-900/80 rounded-xl backdrop-blur-lg">
					<div className="p-6 text-center">
						<h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Unlock More Features</h2>
						<p className="text-gray-700 dark:text-gray-300 mb-4 text-sm">
							Register to get up to <span className="font-semibold text-primary-600">100GB</span> upload space, encryption, unlock time, and more.
						</p>
						<div className="flex flex-col sm:flex-row gap-3 justify-center items-center w-full">
							<Button
								variant="primary"
								size="md"
								className="px-6 py-2 rounded-full shadow w-full sm:w-auto"
								onClick={() => navigate("/login", { state: { from: location } })}
							>
								Login
							</Button>
							<Button
								variant="outline"
								size="md"
								className="border-primary-600 text-primary-600 px-6 py-2 rounded-full shadow w-full sm:w-auto"
								onClick={() => navigate("/signup", { state: { from: location } })}
							>
								Register
							</Button>
						</div>
					</div>
				</div>
			)}

			<div className={`${!user ? 'pointer-events-none opacity-85' : ''}`}>
				<div>
					<div className="flex items-center mb-2">
						<button
							type="button"
							disabled={!user}
							onClick={() => setIsLocked(!isLocked)}
							className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors ease-in-out duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${isLocked ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
							role="switch"
							aria-checked={isLocked}
						>
							<span
								className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition ease-in-out duration-200 ${isLocked ? 'translate-x-5' : 'translate-x-0'}`}
							></span>
						</button>
						<span className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-300">
							<Clock className="h-4 w-4 inline-block mr-1" />
							Set Unlock Time
						</span>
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
									onChange={(e) => setUnlockTime(e.target.value)}
									className="pl-10 block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
								/>
							</div>
						</div>
					)}
				</div>
				<div>
					<div className="flex items-center mb-2">
						<button
							type="button"
							disabled={!user}
							onClick={toggleEncryption}
							className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors ease-in-out duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${isEncrypted ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
							role="switch"
							aria-checked={isEncrypted}
						>
							<span
								className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition ease-in-out duration-200 ${isEncrypted ? 'translate-x-5' : 'translate-x-0'}`}
							></span>
						</button>
						<span className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-300">
							<Shield className="h-4 w-4 inline-block mr-1" />
							Enable Encryption
						</span>
					</div>
					{isEncrypted && (
						<div className="space-y-1">
							<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
								<Shield className="h-4 w-4 inline-block mr-1" />
								Encryption Password
							</label>
							<div className="relative">
								<Input
									type="text"
									value={password}
									onChange={(e) => setPassword(e.target.value)}
									placeholder="Password for encryption"
									leftIcon={<Lock className="h-4 w-4" />}
									className="pl-10 block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
								/>
							</div>
						</div>
					)}
				</div>
				<div className="mb-4">
					<Button
						variant="outline"
						size="sm"
						className="flex items-center gap-2 justify-between w-full rounded-full px-4 shadow-sm transition-all hover:shadow-md"
						onClick={() => setShowAdvanced(!showAdvanced)}
					>
						<ChevronUp className={`h-4 w-4 transition-transform duration-300 ${showAdvanced ? 'rotate-180' : ''}`} />
						<span>
							{
								showAdvanced ? 'Hide Advanced Options' : 'Show Advanced Options'
							}
						</span>
					</Button>
				</div>
				{/* Smart Expiry & Ephemeral Options */}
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
								<div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
									<button
										type="button"
										disabled={!user}
										onClick={() => setDeleteAfterDownload(v => !v)}
										className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${deleteAfterDownload ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
										role="switch"
										aria-checked={deleteAfterDownload}
									>
										<span className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition duration-200 ${deleteAfterDownload ? 'translate-x-5' : 'translate-x-0'}`}></span>
									</button>
									<span>Delete After Download</span>
								</div>
								<div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
									<button
										type="button"
										disabled={!user}
										onClick={() => setDeleteAfterFirstView(v => !v)}
										className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${deleteAfterFirstView ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
										role="switch"
										aria-checked={deleteAfterFirstView}
									>
										<span className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition duration-200 ${deleteAfterFirstView ? 'translate-x-5' : 'translate-x-0'}`}></span>
									</button>
									<span>Delete After First View</span>
								</div>
								<div>
									<label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Max Accesses (Total)</label>
									<Input disabled={!user} type="number" min="1" value={maxAccesses} onChange={e=>setMaxAccesses(e.target.value)} placeholder="e.g. 10" />
								</div>
								<div>
									<label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Inactivity Days</label>
									<Input disabled={!user} type="number" min="1" value={inactivityDays} onChange={e=>setInactivityDays(e.target.value)} placeholder="e.g. 7" />
								</div>
								<div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
									<button
										type="button"
										disabled={!user}
										onClick={() => setAutoExtend(v => !v)}
										className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${autoExtend ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
										role="switch"
										aria-checked={autoExtend}
									>
										<span className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition duration-200 ${autoExtend ? 'translate-x-5' : 'translate-x-0'}`}></span>
									</button>
									<span>Auto Extend Near Expiry</span>
								</div>
							</div>
							<p className="text-[11px] leading-snug text-gray-500 dark:text-gray-400">
								Ephemeral options let you enforce single-use links, cap total accesses, remove files after inactivity, or auto-extend popular files before expiry.
							</p>
							{/* Unlock Time */}
							<div>
								<div className="flex items-center mb-2">
									<button
										type="button"
										disabled={!user}
										onClick={() => setIsLocked(!isLocked)}
										className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors ease-in-out duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${isLocked ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
										role="switch"
										aria-checked={isLocked}
									>
										<span
											className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition ease-in-out duration-200 ${isLocked ? 'translate-x-5' : 'translate-x-0'}`}
										></span>
									</button>
									<span className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-300">
										<Clock className="h-4 w-4 inline-block mr-1" />
										Set Unlock Time
									</span>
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
												onChange={(e) => setUnlockTime(e.target.value)}
												className="pl-10 block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
											/>
										</div>
									</div>
								)}
							</div>
							{/* Encryption */}
							<div>
								<div className="flex items-center mb-2">
									<button
										type="button"
										disabled={!user}
										onClick={toggleEncryption}
										className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors ease-in-out duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${isEncrypted ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
										role="switch"
										aria-checked={isEncrypted}
									>
										<span
											className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition ease-in-out duration-200 ${isEncrypted ? 'translate-x-5' : 'translate-x-0'}`}
										></span>
									</button>
									<span className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-300">
										<Shield className="h-4 w-4 inline-block mr-1" />
										Enable Encryption
									</span>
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
												onChange={(e) => setPassword(e.target.value)}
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
			<UploadButtonWithProgress
				className='mt-24 md:mt-12'
				handleSubmit={handleSubmit}
				uploading={uploading}
				files={files}
				progresses={progresses}
			/>
		</div>
	)
}

export default AdvanceSettings;