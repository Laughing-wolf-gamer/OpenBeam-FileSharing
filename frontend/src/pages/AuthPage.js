import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogIn, UserPlus, Mail, Lock, User, ArrowRight, Github, AtSign } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useToast } from '../contexts/ToastingContext';
import CaptchaInput from '../components/layouts/CaptchaInput';
import { BASE_URL } from '../config';


export const LoginPage = () => {
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [captchaVerified, setCaptchaVerified] = useState(false);
	const { login,authUsingGithub,user, isLoading,error } = useAuth();
	const [rememberMe, setRememberMe] = useState(false);
	const navigate = useNavigate();
	const{createCheckToast} = useToast();
	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!email || !password) {
			createCheckToast('warning','Please enter both email and password');
			return;
		}
		
		login({email, password});
	};
	useEffect(() => {
		const stored = localStorage.getItem('remember-me') === 'true';
		setRememberMe(stored);
	}, []);

	const handleChangeRememberMe = (e) => {
		setRememberMe(e.target.checked);
		localStorage.setItem('remember-me', e.target.checked);
	};
	useEffect(()=>{
		if(user){
			navigate('/upload');
		}
	},[user])

	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.5 }}
					className="max-w-md mx-auto"
				>
					<Card>
						<CardHeader>
							<CardTitle className="text-2xl">Log in to BeamDrop</CardTitle>
							<CardDescription>
							Welcome back! Log in to access your account.
							</CardDescription>
						</CardHeader>
						<CardContent>
							<form onSubmit={handleSubmit} aria-disabled = {isLoading || !captchaVerified} className="space-y-4">
								{error && (
									<div className="p-3 bg-error-100 dark:bg-error-900 text-error-800 dark:text-error-200 text-sm rounded-md">
										{error}
									</div>
								)}
								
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
											checked = {rememberMe}
											id="remember-me"
											name="remember-me"
											type="checkbox"
											defaultChecked = {true}
											onChange={handleChangeRememberMe}
											className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
										/>
										<label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
											Remember me
										</label>
									</div>
									
									<div className="text-sm">
										<Link to="/forgot-password" className="font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400">
											Forgot your password?
										</Link>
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
							
							<div className="mt-6">
								<div className="relative">
									<div className="absolute inset-0 flex items-center">
										<div className="w-full border-t border-gray-300 dark:border-gray-700"></div>
									</div>
									<div className="relative flex justify-center text-sm">
										<span className="px-2 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400">
											Or continue with
										</span>
									</div>
								</div>
								
								<div className="mt-6 grid grid-cols-2 gap-3">
									<Button
										onClick = {()=> window.location.href = `${BASE_URL}/auth/github`}
										type="button"
										variant="outline"
										fullWidth
										leftIcon={<Github className="h-5 w-5" />}
									>
										GitHub
									</Button>
									<Button
										type="button"
										variant="outline"
										fullWidth
										leftIcon={<AtSign className="h-5 w-5" />}
									>
										Google
									</Button>
								</div>
							</div>
						</CardContent>
						<CardFooter>
							<p className="text-center text-sm text-gray-600 dark:text-gray-400">
                                Don't have an account?{' '}
                                <Link
                                    to="/signup"
                                    className="font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400"
                                >
                                    Sign up
                                </Link>
							</p>
						</CardFooter>
					</Card>
				</motion.div>
			</div>
		</div>
	);
};

export const SignUpPage = () => {
	const [email, setEmail] = useState('');
	const{
		createCheckToast
	} = useToast();
	const [captchaVerified, setCaptchaVerified] = useState(false);
	const [password, setPassword] = useState('');
	const [displayName, setDisplayName] = useState('');
	const [rememberMe, setRememberMe] = useState(false);
	const { register,user, isLoading,error } = useAuth();
	const navigate = useNavigate();

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!email || !password || !displayName) {
			return;
		}
		if (!captchaVerified) {
			createCheckToast('warning', 'Please verify CAPTCHA');
			return;
		}
		
        register({email, password, name:displayName});
	};
	useEffect(() => {
		const stored = localStorage.getItem('remember-me') === 'true';
		setRememberMe(stored);
	}, []);

	const handleChangeRememberMe = (e) => {
		setRememberMe(e.target.checked);
		localStorage.setItem('remember-me', e.target.checked);
	};
	useEffect(()=>{
		if(user){
			navigate('/upload');
		}
	},[user])

	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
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
							Sign up to unlock all BeamDrop features.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<form onSubmit={handleSubmit} aria-disabled={isLoading || captchaVerified === false} className="space-y-4">
							{error && (
								<div className="p-3 bg-error-100 dark:bg-error-900 text-error-800 dark:text-error-200 text-sm rounded-md">
									{error}
								</div>
							)}
							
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
									checked = {rememberMe}
									id="remember-me"
									name="remember-me"
									type="checkbox"
									defaultChecked = {true}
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
									<Link to="/terms" className="text-primary-600 hover:text-primary-500 dark:text-primary-400">
										Terms of Service
									</Link>
									{' '}and{' '}
									<Link to="/privacy" className="text-primary-600 hover:text-primary-500 dark:text-primary-400">
										Privacy Policy
									</Link>
								</label>
							</div>
							
							<Button
								type="submit"
								fullWidth
								isLoading={isLoading || captchaVerified === false}
								leftIcon={<UserPlus className="h-5 w-5" />}
							>
								Sign up
							</Button>
						</form>
						
						<div className="mt-6">
							<div className="relative">
								<div className="absolute inset-0 flex items-center">
								<div className="w-full border-t border-gray-300 dark:border-gray-700"></div>
								</div>
								<div className="relative flex justify-center text-sm">
								<span className="px-2 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400">
									Or continue with
								</span>
								</div>
							</div>
							
							<div className="mt-6 grid grid-cols-2 gap-3">
								<Button
									type="button"
									variant="outline"
									fullWidth
									leftIcon={<Github className="h-5 w-5" />}
								>
								GitHub
								</Button>
								<Button
									type="button"
									variant="outline"
									fullWidth
									leftIcon={<AtSign className="h-5 w-5" />}
								>
									Google
								</Button>
							</div>
						</div>
					</CardContent>
					<CardFooter>
						<p className="text-center text-sm text-gray-600 dark:text-gray-400">
						Already have an account?{' '}
						<Link
							to="/login"
							className="font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400"
						>
							Log in
						</Link>
						</p>
					</CardFooter>
					</Card>

					<div className="mt-10">
					<h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
						Why sign up for BeamDrop?
					</h3>
					<ul className="space-y-3">
						{[
						'Track all your file transfers in one place',
						'Increased file size limits (up to 20GB per file)',
						'Longer file retention (up to 90 days)',
						'Advanced security features',
						'Create your own shareable inbox',
						].map((benefit, index) => (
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
