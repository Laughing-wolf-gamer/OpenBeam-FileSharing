import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui/Button';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronUp, Lock, Clock, Shield, Upload } from 'lucide-react';
import { Input } from '../ui/Input';
import { AnimatePresence, motion } from 'framer-motion';
import UploadButtonWithProgress from './UploadButtonWithProgress';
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
	handleSubmit,

}) => {
	const [showAdvanced, setShowAdvanced] = useState(false);
	const [guestEmail, setGuestEmail] = useState('');
	const [emailError, setEmailError] = useState('');
	const [otpSent, setOtpSent] = useState(false);
	const [otp, setOtp] = useState('');
	const [otpError, setOtpError] = useState('');
	const { user } = useAuth();
	const location = useLocation();
	const navigate = useNavigate();
	const [isVerified, setIsVerified] = useState(!!user);
	const [isLoading,setIsLoading] = useState(false);

	const sendOtpToEmail = async (email) => {
		try {
			const res = await fetch(`${BASE_URL}/v1/verify-email/send-otp`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email })
			});
			const data = await res.json();
			if (data.success) {
				setOtpSent(true);
				setEmailError('');
				return true;
			} else {
				setEmailError(data.message || 'Failed to send OTP');
				return false;
			}
		} catch (error) {
			setEmailError('Email is not Valid');
			return false;
		}
	};

	const verifyOtp = async (email, otp) => {
		try {
			const res = await fetch(`${BASE_URL}/v1/verify-email/verify-otp`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email, otp })
			});
			const data = await res.json();
			if (data.verified) {
				setOtpError('');
				return true;
			} else {
				setOtpError(data.message || 'Invalid OTP');
				return false;
			}
		} catch (error) {
			setOtpError('OTP verification failed');
			return false;
		}
	};

	const handleUploadClick = useCallback(async (e) => {
		e.preventDefault();
		if (!user) {
			if (!guestEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(guestEmail)) {
				setEmailError('Please enter a valid email address.');
				return;
			}
			if (!otpSent) {
				const sent = await sendOtpToEmail(guestEmail);
				if (!sent) return;
				return;
			}
			if (!otp || otp.length < 4) {
				setOtpError('Please enter the OTP sent to your email.');
				return;
			}
			const verified = await verifyOtp(guestEmail, otp);
			if (!verified) return;
			setEmailError('');
			setOtpError('');
			setIsVerified(true);
			// Do not submit here; wait for user to click upload
			return;
		}
		
	}, [user, guestEmail, otp, otpSent, handleSubmit,isVerified,files]);

	const handleUpload = useCallback (async(e)=>{
		e.preventDefault();
		if(!user){
			if(!isVerified) return;
			handleSubmit?.(guestEmail);
			return;
		}
		handleSubmit?.(user.email);
	},[
		user,
		guestEmail,
		otp,
		otpSent,
		handleSubmit,
		isVerified,
		files,
		uploadingFolder,

	])
	const checkGuestVerified = ()=>{
		if(user) return true;
		return !user && isVerified
	}
	useEffect(()=>{
		if(!user){
			switch(uploadType){
				case 'file':
					if(files.length <= 0){
						setIsVerified(false);
						setOtpSent(false);
						setEmailError('');
						setOtp('')
						setOtpError('');
						setGuestEmail('');
					}
				break;
				case 'folder':
					if(uploadingFolder.length <= 0){
						setIsVerified(false);
						setOtpSent(false);
						setEmailError('');
						setOtp('')
						setOtpError('');
						setGuestEmail('');
					}
				break;
			}
		}else{
			setIsVerified(true);
		}
	},[files,uploadingFolder,user])
	return (
		<div className='relative'>
			{!user && (
				<>
					{!isVerified ? (
						<div className="mb-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm space-y-4">
							<h1 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
								<Shield className="h-4 w-4 text-primary-500" />
								Guest Safety Verification
							</h1>

							<p className="text-xs text-gray-500 dark:text-gray-400">
								Verify your email to securely access shared files on OpenBeam. 
								We use a quick one-time password (OTP) system to keep your data safe.
							</p>

							{/* Step 1: Email */}
							{!otpSent && (
								<div className="space-y-2">
									<label className="text-xs font-medium text-gray-600 dark:text-gray-300">
										Enter your email to continue
									</label>
									<div className="flex flex-col md:flex-row gap-2 ">
										<input
											disabled={isLoading}
											type="email"
											value={guestEmail}
											onChange={(e) => {
												setGuestEmail(e.target.value);
												setEmailError('');
											}}
											placeholder="you@example.com"
											className="flex-1 w-full"
										/>
										<Button
											variant="primary"
											size="sm"
											className="px-4"
											disabled={
												!guestEmail ||
												!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(guestEmail) ||
												isLoading
											}
											onClick={async () => {
												setIsLoading(true);
												const sent = await sendOtpToEmail(guestEmail);
												if (sent) setOtpSent(true);
												setIsLoading(false);
											}}
										>
											Send OTP
										</Button>
									</div>
									{emailError && (
										<p className="text-red-600 text-xs mt-1">{emailError}</p>
									)}

									<p className="sr-only">
										OpenBeam requires a valid email address to send you a one-time password (OTP) 
										for secure file access. Enter your active email to continue.
									</p>
								</div>
							)}

							{/* Step 2: OTP */}
							{otpSent && (
								<div className="space-y-2">
									<label className="text-xs font-medium text-gray-600 dark:text-gray-300">
										Enter the 6-digit OTP we sent to{" "}
										<span className="font-semibold">{guestEmail}</span>
									</label>
									
									{/* OTP 6-digit input as boxes */}
									<div className="flex gap-2 justify-center">
										{Array.from({ length: 6 }).map((_, idx) => (
											<input
												key={idx}
												type="text"
												inputMode="numeric"
												maxLength={1}
												disabled={isLoading}
												value={otp[idx] || ''}
												onChange={e => {
													const val = e.target.value.replace(/[^0-9]/g, '');
													const newOtp = otp.split('');
													newOtp[idx] = val;
													const joined = newOtp.join('').slice(0, 6);
													setOtp(joined);
													setOtpError('');
													// Move focus to next box
													if (val && idx < 5) {
														document.getElementById(`otp-box-${idx + 1}`)?.focus();
													}
												}}
												onPaste={e => {
													const paste = e.clipboardData.getData('Text').replace(/[^0-9]/g, '').slice(0, 6);
													if (paste.length === 6) {
														setOtp(paste);
														setOtpError('');
														// Focus last box
														setTimeout(() => {
															document.getElementById('otp-box-5')?.focus();
														}, 0);
														e.preventDefault();
													}
												}}
												onKeyDown={e => {
													if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
														const newOtp = otp.split('');
														newOtp[idx - 1] = '';
														setOtp(newOtp.join(''));
														document.getElementById(`otp-box-${idx - 1}`)?.focus();
														e.preventDefault();
													}
												}}
												id={`otp-box-${idx}`}
												className="w-10 h-12 text-center text-lg font-mono border border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800"
												placeholder="•"
											/>
										))}
									</div>
									
									<div className="flex justify-center gap-2">
										<Button
											variant="primary"
											size="sm"
											className="px-4"
											disabled={otp.length < 6 || isLoading}
											onClick={async () => {
												setIsLoading(true);
												const verified = await verifyOtp(guestEmail, otp);
												if (verified) {
													setOtpError('');
													setIsVerified(true);
												}
												setIsLoading(false);
											}}
										>
											Verify
										</Button>
									</div>
									{otpError && (
										<p className="text-red-600 text-xs mt-1">{otpError}</p>
									)}
									<button
										type="button"
										className="text-xs text-primary-600 hover:underline mt-1"
										onClick={() => sendOtpToEmail(guestEmail)}
									>
										Resend OTP
									</button>

									<p className="sr-only">
										Enter the verification code from your email to confirm your identity 
										and gain access to the shared file. If you didn’t receive the code, 
										use the Resend OTP option.
									</p>
								</div>
							)}
						</div>
					) : (
						<div className="mb-6 bg-green-50 dark:bg-green-900/40 border border-green-300 dark:border-green-600 rounded-xl p-4 flex items-center justify-between">
							<p className="text-green-700 dark:text-green-300 text-sm font-semibold">
								✅ Email verified: {guestEmail}
							</p>
							<Button
								variant="ghost"
								size="xs"
								onClick={() => {
									setIsVerified(false);
									setGuestEmail('');
									setOtp('');
									setOtpSent(false);
								}}
							>
								Change
							</Button>
						</div>
					)}

					{/* Upgrade Prompt stays same */}
					<div className="relative z-10 flex flex-col lg:flex-col items-center justify-between gap-4 bg-white/80 dark:bg-gray-900/80 rounded-xl p-6 backdrop-blur-lg shadow">
						<div className="text-center md:text-left">
							<h2 className="text-base md:text-lg font-semibold text-gray-900 dark:text-white">
								Unlock More Features 🚀
							</h2>
							<p className="text-gray-700 dark:text-gray-300 text-sm mt-1">
								Register to get up to{" "}
							<span className="font-semibold text-primary-600">100GB</span> upload
								space, encryption, link expiry controls, and more.
							</p>
						</div>
						<div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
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
			{
				uploadType === 'file' ? (
					<UploadButtonWithProgress
						handleSubmit={handleUpload}
						uploading={uploading}
						files={files}
						progresses={progresses}
					/>
				) : uploadType === 'folder' ? (
					<Button
						onClick={handleUpload}
						fullWidth
						size="lg"
						isLoading={uploading}
						disabled={uploadingFolder.length === 0 || uploading || !checkGuestVerified()}
						leftIcon={<Upload className="h-5 w-5" />}
					>
						Upload & Generate Link {folderUploadProgress > 0 && `(${folderUploadProgress}%)`}
					</Button>
				) : null
			}
			
		</div>
	)
}

export default AdvanceSettings;