import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui/Button';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronUp, Lock, Clock, Shield, Upload, Info } from 'lucide-react';
import { Input } from '../ui/Input';
import { AnimatePresence, motion } from 'framer-motion';
import UploadButtonWithProgress from './UploadButtonWithProgress';
import FolderUploadButtonWithProgress from './FolderUploadButtonWithProgress';
import { useAuthOverlay } from '../overlays/AuthOverlay';
import { BASE_URL } from '../../config';

const AdvanceSettings = ({
    uploadType = 'file',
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

    uploadingFolder,
    folderUploadProgress,
    files,

    uploading,
    progresses,
	totalProgress,
    handleSubmit,
	uploadButtonClassName = '',
}) => {
	const {open} = useAuthOverlay();
    const [showAdvanced, setShowAdvanced] = useState(false);

    // Guest email only (no OTP)
    const [guestEmail, setGuestEmail] = useState('');
    const [emailError, setEmailError] = useState('');

    const { user } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const isValidEmail = useMemo(
        () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail),
        [guestEmail]
    );

    const handleUpload = useCallback(async (e) => {
        e.preventDefault();
        if (!user) {
            if (!isValidEmail) {
                setEmailError('Enter a valid email to continue');
                return;
            }
            await handleSubmit?.(guestEmail.trim());
            return;
        }
        await handleSubmit?.(user.email);
    }, [user, guestEmail, isValidEmail, handleSubmit]);

    // Reset guest email input when list is cleared
    useEffect(() => {
        if (!user) {
            if ((uploadType === 'file' && files.length === 0) ||
                (uploadType === 'folder' && uploadingFolder.length === 0)) {
                setGuestEmail('');
                setEmailError('');
            }
        }
    }, [user, files, uploadingFolder, uploadType]);

    return (
        <div className='relative'>
            {!user && (
                <>
					{/* Upgrade Prompt */}
                    <div className="relative z-10 flex flex-col lg:flex-col items-center justify-between gap-4 bg-white/80 dark:bg-gray-900/80 rounded-xl p-6 backdrop-blur-lg shadow">
                        <div className="text-center md:text-left">
                            <h2 className="text-base md:text-lg font-semibold text-gray-900 dark:text-white">
                                Unlock More Features 
                            </h2>
                            <p className="text-gray-700 dark:text-gray-300 text-sm mt-1">
                                Login/Register to get up to{" "}
                                <span className="font-semibold text-primary-600">100GB</span> upload
                                space, encryption, link expiry controls, and more.
                            </p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                            <Button
                                variant="primary"
                                size="md"
                                className="px-6 py-2 rounded-full shadow w-full sm:w-auto"
                                onClick={() => open('login')}
                            >
                                Login
                            </Button>
                            <Button
                                variant="outline"
                                size="md"
                                className="border-primary-600 text-primary-600 px-6 py-2 rounded-full shadow w-full sm:w-auto"
                                onClick={() => open('signup')}
                            >
                                SignUp
                            </Button>
                        </div>
                    </div>

					{/* Guest Email Input */}
                    <div className="mb-6 relative rounded-2xl p-[1px] bg-gradient-to-r from-blue-500 via-emerald-400 to-white shadow-md">
						<div className="bg-white dark:bg-gray-900 rounded-2xl p-5 space-y-5">
							<h1 className="text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
								Your Email
							</h1>

							<div className="flex items-start gap-3 rounded-xl border border-emerald-200/40 dark:border-emerald-900/40 bg-gradient-to-r from-blue-50/70 via-emerald-50/70 to-white/70 dark:from-blue-900/30 dark:via-emerald-900/30 dark:to-gray-900/30 p-4 shadow-sm backdrop-blur-sm">
								<div className="p-1.5 rounded-full bg-emerald-500/10">
									<Info className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5" />
								</div>
								<p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
									Enter a valid email where you’d like to receive your file link.{" "}
									<span className="block text-emerald-600 dark:text-emerald-400 font-medium mt-1">
										We’ll keep your address private and secure.
									</span>
								</p>
							</div>

							{/* Input field */}
							<div className="space-y-2">
								<label className="text-xs font-semibold text-gray-700 dark:text-gray-300 tracking-wide">
									Email Address
								</label>

								<div className="relative group">
									<div className="absolute -inset-[2px] rounded-xl bg-gradient-to-r from-blue-500 via-green-400 to-white opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 blur-[2px]" />
									<Input
										type="email"
										value={guestEmail}
										onChange={(e) => {
											setGuestEmail(e.target.value);
											setEmailError("");
										}}
										placeholder="YourEmail@email.com"
										className="w-full relative z-10 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-0 focus:outline-none focus:border-transparent px-3 py-2 shadow-sm transition-all duration-300 group-focus-within:shadow-lg"
									/>
								</div>

								{emailError && (
									<p className="text-red-500 text-xs mt-1">{emailError}</p>
								)}
							</div>
						</div>
					</div>
                </>
            )}
            <div className={`${!user ? 'pointer-events-none opacity-0' : ''}`}>
                <div className="mb-4">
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
                                <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                                    <button
                                        type="button"
                                        disabled={!user}
                                        onClick={() => setRequiredAccess(v => !v)}
                                        className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${requiredAccess ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
                                        role="switch"
                                        aria-checked={requiredAccess}
                                    >
                                        <span className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition duration-200 ${requiredAccess ? 'translate-x-5' : 'translate-x-0'}`}></span>
                                    </button>
                                    <span>Required Access</span>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Max Accesses (Total)</label>
                                    <Input disabled={!user} type="number" min="1" value={maxAccesses} onChange={e=>setMaxAccesses(e.target.value)} placeholder="e.g. 10" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Inactivity Days</label>
                                    <Input disabled={!user} type="number" min="1" value={inactivityDays} onChange={e=>setInactivityDays(e.target.value)} placeholder="e.g. 7" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Auto Extend Threshold</label>
                                    <Input disabled={!user} type="number" min="1" value={autoExtendThreshold} onChange={e=>setAutoExtendThreshold(e.target.value)} placeholder="e.g. 7" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Auto Extend By</label>
                                    <Input disabled={!user} type="number" min="1" value={autoExtendBy} onChange={e=>setAutoExtendBy(e.target.value)} placeholder="e.g. 7" />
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
								{/* <div className="space-y-1">
									<label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Custom Link (optional)</label>
									<div className="flex gap-2">
										<Input
											type="text"
											value={customLink}
											onChange={(e) => { setCustomLink(e.target.value); setCustomLinkStatus(null); }}
											onBlur={() => checkAvailability(customLink)}
											placeholder="e.g. project-alpha"
										/>
										<span className={`text-xs self-center ${customLinkStatus === 'available' ? 'text-emerald-600' : customLinkStatus === 'taken' ? 'text-red-500' : 'text-gray-500'}`}>
											{customLinkStatus === 'available' ? 'Available' : customLinkStatus === 'taken' ? 'Taken' : ''}
										</span>
									</div>
								</div> */}
                            </div>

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

            {uploadType === 'file' ? (
                <UploadButtonWithProgress
                    handleSubmit={handleUpload}
                    uploading={uploading}
                    files={files}
                    progresses={progresses}
					totalProgress={totalProgress}
					className={uploadButtonClassName}
                />
            ) : uploadType === 'folder' ? (
				<FolderUploadButtonWithProgress
					handleSubmit={handleUpload}
                    uploading={uploading}
                    files={uploadingFolder}
                    progresses={folderUploadProgress}
					totalProgress={folderUploadProgress}
				/>
            ) : null}
			{/* {uploadType === 'file' ? (
				<UploadButtonWithProgress
					handleSubmit={onSubmitWithCustomLink}
					uploading={uploading}
					files={files}
					progresses={progresses}
					totalProgress={totalProgress}
					className={uploadButtonClassName}
				/>
			) : uploadType === 'folder' ? (
				<FolderUploadButtonWithProgress
					handleSubmit={onSubmitWithCustomLink}
					uploading={uploading}
					files={uploadingFolder}
					progresses={folderUploadProgress}
					totalProgress={folderUploadProgress}
				/>
			) : null} */}
        </div>
    )
}

export default AdvanceSettings;