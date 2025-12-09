import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { LogIn, UserPlus, Mail, Lock, User, ArrowRight, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import {useGoogleLogin} from '@react-oauth/google'
import { useToast } from '../contexts/ToastingContext';
import CaptchaInput from '../components/layouts/CaptchaInput';
import { BASE_URL, CLIENT_URL } from '../config';
import { Button } from '../components/ui/Button';
import { useSettings } from '../contexts/SettingContext';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import logger from '../utils/logger.utils';
import SEOManager from '../hooks/SEOManager';
import { useAuthOverlay } from '../components/overlays/AuthOverlay';

const GoogleIcon = () => (
	<svg
		xmlns="http://www.w3.org/2000/svg"
		width="20"
		height="20"
		viewBox="0 0 48 48"
	>
		<path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303A11.994 11.994 0 0 1 12 24c0-6.627 5.373-12 12-12 3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C33.036 6.053 28.736 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.342-.138-2.651-.389-3.917z" />
		<path fill="#FF3D00" d="M6.306 14.691l6.571 4.819A11.959 11.959 0 0 1 12 24c0 2.09.546 4.053 1.504 5.762l-6.571 4.82A19.924 19.924 0 0 1 4 24c0-3.39.846-6.587 2.306-9.309z" />
		<path fill="#4CAF50" d="M24 44c4.736 0 9.036-2.053 12.059-5.382l-5.657-5.657C28.843 34.846 26.059 36 24 36c-5.146 0-9.514-3.266-11.163-7.838l-6.571 4.819C9.6 39.313 16.227 44 24 44z" />
		<path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.08 12.08 0 0 1-4.245 5.961l.003-.002 5.657 5.657C38.929 36.34 44 31.005 44 24c0-1.342-.138-2.651-.389-3.917z" />
	</svg>
);

const SocialAuthButtons = ({ allowGit, allowGoogle, onGithub, onGoogle,isLoading = false }) => {
	const {toast} = useToast();
	const responseGoogle = useCallback((authResult) => {
		try {
			if(authResult && authResult.access_token){
				const {access_token} = authResult;
				onGoogle?.(access_token);
			}
		} catch (error) {
			logger.error("Google login error:", error);
			toast('error', 'Google login failed. Please try again.');
		}
	}, [onGoogle, toast,]);
	const googleLogin = useGoogleLogin({
		onSuccess:responseGoogle,
		onError:responseGoogle,
		flow:"implicit",
	})
	if (!allowGit && !allowGoogle) return null;
	return (
		<div className="mt-4">
			<div className="grid grid-cols-2 gap-3">
				<Button
					type="button"
					variant="outline"
					isLoading={isLoading}
					fullWidth
					leftIcon={
						<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" role="img" aria-label="GitHub" fill="currentColor">
							<title>GitHub</title>
							<path d="M12 .5C5.73.5.86 5.37.86 11.64c0 4.84 3.14 8.95 7.5 10.4.55.1.75-.24.75-.53v-1.85c-3.05.66-3.7-1.41-3.7-1.41-.5-1.27-1.22-1.61-1.22-1.61-.99-.68.08-.67.08-.67 1.1.08 1.68 1.13 1.68 1.13.97 1.66 2.54 1.18 3.16.9.1-.7.38-1.18.68-1.45-2.43-.28-4.99-1.22-4.99-5.44 0-1.2.43-2.18 1.13-2.95-.11-.28-.49-1.4.11-2.92 0 0 .92-.3 3.02 1.13a10.4 10.4 0 0 1 2.75-.37c.93 0 1.86.12 2.74.37 2.09-1.43 3.01-1.13 3.01-1.13.6 1.52.22 2.64.11 2.92.71.77 1.12 1.75 1.12 2.95 0 4.23-2.57 5.15-5.02 5.42.39.34.73 1.02.73 2.06v3.05c0 .29.2.64.76.53 4.36-1.45 7.49-5.56 7.49-10.4C23.14 5.37 18.27.5 12 .5z"/>
						</svg>
					}
					disabled={!allowGit}
					title={!allowGit ? 'GitHub login disabled' : 'Sign in with GitHub'}
					onClick={allowGit ? onGithub : null}
				>
					GitHub
				</Button>

				{/* Google */}
				<Button
					type="button"
					variant="outline"
					fullWidth
					isLoading={isLoading}
					leftIcon={<GoogleIcon />}
					disabled={!allowGoogle}
					title={!allowGoogle ? 'Google login disabled' : 'Sign in with Google'}
					onClick={allowGoogle ? googleLogin : null}
				>
					Google
				</Button>
			</div>
		</div>
	);
};

const SIGNUP_BENEFITS = [
	'Track all your file transfers in one place',
	'Increased file size limits (up to 100GB file)',
	'Longer file retention (up to 90 days)',
	'Advanced security features',
];

export const LoginPage = () => {
	const{open} = useAuthOverlay();
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [captchaVerified, setCaptchaVerified] = useState(false);
	const { login,loginWithGoogleToken, user, isLoading, error } = useAuth();
	const { authFlags } = useSettings();
	const allowEmailPassword = !!authFlags.allowEmailPassword;
	const allowGit = !!authFlags.allowGitLogin;
	const allowGoogle = !!authFlags.allowedGoogleLogin;
	const [rememberMe, setRememberMe] = useState(false);
	const navigate = useNavigate();
	const { toast } = useToast();
	const [showEmailForm, setShowEmailForm] = useState(false);

	const handleSubmit = useCallback((e) => {
		e.preventDefault();
		if (!allowEmailPassword) return;
		if (!email || !password) {
			toast('warning', 'Please enter both email and password');
			return;
		}
		if (!captchaVerified) {
			toast('warning', 'Please verify CAPTCHA');
			return;
		}
		login({ email, password });
	}, [allowEmailPassword, email, password, captchaVerified, login, toast]);

	useEffect(() => {
		const stored = localStorage.getItem('remember-me') === 'true';
		setRememberMe(stored);
	}, []);

	const handleChangeRememberMe = useCallback((e) => {
		setRememberMe(e.target.checked);
		localStorage.setItem('remember-me', e.target.checked);
	}, []);
	const location = useLocation()
	const from = location.state?.from?.pathname || '/';
	useEffect(() => {
		if (user) {
			if(from){
				navigate(from, { replace: true });
			}else{
				navigate('/upload');
			}
		}
	}, [user,from,navigate]);
	

	const allDisabled = !allowEmailPassword && !allowGit && !allowGoogle;

	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<SEOManager
				title={"Log in to OpenBeam"}
				description={"Log in to your OpenBeam account to access your files and settings."}
				keywords={"login, OpenBeam, file sharing"}
				canonical={`${CLIENT_URL}/login`}
			/>
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.5 }}
					className="max-w-md mx-auto"
				>
					<Card>
						<CardHeader>
							<CardTitle className="text-2xl">Log in to OpenBeam</CardTitle>
							<CardDescription>
								Welcome back! Choose a sign-in method.
							</CardDescription>
						</CardHeader>

						<CardContent>
							{error && (
								<div className="p-3 bg-error-100 dark:bg-error-900 text-error-800 dark:text-error-200 text-sm rounded-md">
									{error}
								</div>
							)}
							{allDisabled && (
								<div className="p-3 mb-4 bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 text-sm rounded-md">
									All authentication methods are currently disabled. Please try again later.
								</div>
							)}

							{/* 1) Prioritized Social Logins */}
							<SocialAuthButtons
								allowGit={allowGit}
								allowGoogle={allowGoogle}
								onGithub={() => allowGit && (window.location.href = `${BASE_URL}/auth/github`)}
								onGoogle={(token)=> allowGoogle && loginWithGoogleToken?.(token)}
								isLoading={isLoading}
							/>

							{/* Divider */}
							<div className="relative my-6">
								<div className="absolute inset-0 flex items-center">
									<div className="w-full border-t border-gray-300 dark:border-gray-700" />
								</div>
								<div className="relative flex justify-center text-xs">
									<span className="px-2 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400">
										Prefer email and password?
									</span>
								</div>
							</div>

							{/* 2) Optional Email/Password (collapsed by default) */}
							<button
								type="button"
								onClick={() => setShowEmailForm((v) => !v)}
								className="w-full flex items-center justify-between px-3 py-2 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
								aria-expanded={showEmailForm}
							>
								<span>Email & password Sign In</span>
								<ChevronDown className={`h-4 w-4 transition-transform ${showEmailForm ? 'rotate-180' : ''}`} />
							</button>

							{showEmailForm && allowEmailPassword && (
								<form onSubmit={handleSubmit} aria-disabled={isLoading || !captchaVerified} className="space-y-4 mt-4">
									<Input
										label="Email"
										type="email"
										value={email}
										onChange={(e) => setEmail(e.target.value)}
										placeholder="Enter your email"
										leftIcon={<Mail className="h-4 w-4" />}
										required
									/>
									<Input
										label="Password"
										type="password"
										value={password}
										onChange={(e) => setPassword(e.target.value)}
										placeholder="Enter your password"
										leftIcon={<Lock className="h-4 w-4" />}
										required
									/>
									<CaptchaInput isVerifyied={captchaVerified} onVerify={setCaptchaVerified} />
									<div className="flex items-center justify-between">
										<div className="flex items-center">
											<input
												checked={rememberMe}
												id="remember-me"
												name="remember-me"
												type="checkbox"
												onChange={handleChangeRememberMe}
												className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
											/>
											<label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
												Remember me
											</label>
										</div>
										<div className="text-sm">
											<a href="/forgot-password" target='_blank' rel="noopener noreferrer" className="font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400">
												Forgot your password?
											</a>
										</div>
									</div>
									<Button
										type="submit"
										fullWidth
										disabled={!captchaVerified}
										isLoading={isLoading}
										leftIcon={<LogIn className="h-5 w-5" />}
									>
										Log in
									</Button>
								</form>
							)}

							{!allowEmailPassword && !allDisabled && (
								<div className="mt-4 p-3 bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 text-sm rounded-md">
									Email/password login disabled by administrator.
								</div>
							)}
						</CardContent>

						<CardFooter>
							<p className="text-center text-sm text-gray-600 dark:text-gray-400">
								Don't have an account?{' '}
								<button
									onClick={() => open('signup')}
									className="font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400"
								>
									Sign up
								</button>
							</p>
						</CardFooter>
					</Card>
				</motion.div>
			</div>
		</div>
	);
};

// SignUpPage: apply same priority (social first, collapse email form)
export const SignUpPage = () => {
	const {open} = useAuthOverlay();
	const navigate = useNavigate();
	const { toast } = useToast();
	const [email, setEmail] = useState('');
	const [captchaVerified, setCaptchaVerified] = useState(false);
	const [password, setPassword] = useState('');
	const [displayName, setDisplayName] = useState('');
	const [rememberMe, setRememberMe] = useState(false);
	const { register,loginWithGoogleToken, user, isLoading, error } = useAuth();
	const { Setting, authFlags } = useSettings();
	const allowEmailPassword = !!authFlags.allowEmailPassword;
	const allowGit = !!authFlags.allowGitLogin;
	const allowGoogle = !!authFlags.allowedGoogleLogin;
	const [showEmailForm, setShowEmailForm] = useState(false);

	const handleSubmit = useCallback((e) => {
		e.preventDefault();
		if (!allowEmailPassword) return;
		if (!email || !password || !displayName) return;
		if (!captchaVerified) { toast('warning', 'Please verify CAPTCHA'); return; }
		register({ email, password, name: displayName });
	}, [allowEmailPassword, email, password, displayName, captchaVerified, register, toast]);

	useEffect(() => {
		const stored = localStorage.getItem('remember-me') === 'true';
		setRememberMe(stored);
	}, []);

	const handleChangeRememberMe = useCallback((e) => {
		setRememberMe(e.target.checked);
		localStorage.setItem('remember-me', e.target.checked);
	}, []);

	const location = useLocation()
	const from = location.state?.from?.pathname || '/';
	useEffect(() => {
		if (user) {
			if(from){
				navigate(from, { replace: true });
			}else{
				navigate('/upload');
			}
		}
	}, [user,from,navigate]);

	const allDisabled = !allowEmailPassword && !allowGit && !allowGoogle;

	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<SEOManager
				title={"Log in to OpenBeam"}
				description={"Log in to your OpenBeam account to access your files and settings."}
				keywords={"login, OpenBeam, file sharing"}
				canonical={`${CLIENT_URL}/signup`}
			/>
			
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.5 }}
					className="max-w-md mx-auto"
				>
					<Card>
						<CardHeader>
							<CardTitle className="text-2xl">Create an account</CardTitle>
							<CardDescription>
								Sign up in seconds with social login.
							</CardDescription>
						</CardHeader>

						<CardContent>
							{error && (
								<div className="p-3 bg-error-100 dark:bg-error-900 text-error-800 dark:text-error-200 text-sm rounded-md">
									{error}
								</div>
							)}
							{allDisabled && (
								<div className="p-3 mb-4 bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 text-sm rounded-md">
									All authentication methods are currently disabled. Please try again later.
								</div>
							)}

							{/* Prioritized Social Sign Up */}
							<SocialAuthButtons
								allowGit={allowGit}
								allowGoogle={allowGoogle}
								onGithub={() => allowGit && (window.location.href = `${BASE_URL}/auth/github`)}
								onGoogle={(token)=> allowGoogle && loginWithGoogleToken?.(token)}
								isLoading={isLoading}
							/>

							{/* Divider */}
							<div className="relative my-6">
								<div className="absolute inset-0 flex items-center">
									<div className="w-full border-t border-gray-300 dark:border-gray-700" />
								</div>
								<div className="relative flex justify-center text-xs">
									<span className="px-2 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400">
										Prefer email and password?
									</span>
								</div>
							</div>

							{/* Collapsible Email/Password Sign Up */}
							<button
								type="button"
								onClick={() => setShowEmailForm((v) => !v)}
								className="w-full flex items-center justify-between px-3 py-2 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
								aria-expanded={showEmailForm}
							>
								<span>Email & password Sign Up</span>
								<ChevronDown className={`h-4 w-4 transition-transform ${showEmailForm ? 'rotate-180' : ''}`} />
							</button>

							{showEmailForm && allowEmailPassword && (
								<form onSubmit={handleSubmit} aria-disabled={isLoading || !captchaVerified} className="space-y-4 mt-4">
									<Input
										label="Name"
										type="text"
										value={displayName}
										onChange={(e) => setDisplayName(e.target.value)}
										placeholder="Enter your name"
										leftIcon={<User className="h-4 w-4" />}
										required
									/>
									<Input
										label="Email"
										type="email"
										value={email}
										onChange={(e) => setEmail(e.target.value)}
										placeholder="Enter your email"
										leftIcon={<Mail className="h-4 w-4" />}
										required
									/>
									<Input
										label="Password"
										type="password"
										value={password}
										onChange={(e) => setPassword(e.target.value)}
										placeholder="Create a password"
										leftIcon={<Lock className="h-4 w-4" />}
										helperText="Must be at least 8 characters"
										required
									/>
									<CaptchaInput isVerifyied={captchaVerified} onVerify={setCaptchaVerified} />
									<div className="flex items-center">
										<input
											checked={rememberMe}
											id="remember-me"
											name="remember-me"
											type="checkbox"
											defaultChecked={true}
											onChange={handleChangeRememberMe}
											className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
										/>
										<label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
											Remember me
										</label>
									</div>
									<div className="flex items-center">
										<input
											id="terms"
											name="terms"
											type="checkbox"
											className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
											required
										/>
										<label htmlFor="terms" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
											I agree to the{' '}
											<a href="/terms" target='_blank' rel="noopener noreferrer" className="text-primary-600 hover:text-primary-500 dark:text-primary-400">
												Terms of Service
											</a>
											{' '}and{' '}
											<a href="/privacy" target='_blank' rel="noopener noreferrer" className="text-primary-600 hover:text-primary-500 dark:text-primary-400">
												Privacy Policy
											</a>
										</label>
									</div>
									<Button
										type="submit"
										fullWidth
										disabled={isLoading || !captchaVerified}
										isLoading={isLoading}
										leftIcon={<UserPlus className="h-5 w-5" />}
									>	
										Sign up
									</Button>
								</form>
							)}

							{!allowEmailPassword && !allDisabled && (
								<div className="mt-4 p-3 bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 text-sm rounded-md">
									Email/password registration disabled by administrator.
								</div>
							)}
						</CardContent>

						<CardFooter>
							<p className="text-center text-sm text-gray-600 dark:text-gray-400">
								Already have an account?{' '}
								<button
									onClick={() => open('login')}
									className="font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400"
								>
									Log in
								</button>
							</p>
						</CardFooter>
					</Card>
					<div className="mt-10">
						<h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
							Why sign up for {Setting?.seo?.siteTitle || "OpenBeam"}?
						</h3>
						<ul className="space-y-3">
							{SIGNUP_BENEFITS.map((benefit, index) => (
								<motion.li
									key={index}
									initial={{ opacity: 0, x: -20 }}
									animate={{ opacity: 1, x: 0 }}
									transition={{ duration: 0.3, delay: index * 0.1 }}
									className="flex items-start"
								>
									<ArrowRight className="h-5 w-5 text-primary-500 mr-2 mt-0.5 flex-shrink-0" />
									<span className="text-gray-700 dark:text-gray-300">{benefit}</span>
								</motion.li>
							))}
						</ul>
					</div>
				</motion.div>
			</div>
		</div>
	);
};


