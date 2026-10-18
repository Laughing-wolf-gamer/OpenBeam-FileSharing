import { trackConversion } from '../utils/analytics';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Github, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { useAuth } from '../contexts/AuthContext';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import logger from '../utils/logger.utils';
import { useAuthOverlay } from '../components/overlays/AuthOverlay';
import { isBrowser } from '../utils/browser';

export const GitHubCallbackPage = () => {
	const {open} = useAuthOverlay();
	const [searchParams] = useSearchParams();
	const navigate = useNavigate();
	const { loginWithToken,user } = useAuth();
	const [state, setState] = useState('loading');
	const [error, setError] = useState('');
	const [userInfo, setUserInfo] = useState(null);

	const token = searchParams.get('token');
	const errorParam = searchParams.get('error');

	useEffect(() => {
		if (errorParam) {
			setState('error');
			setError(errorParam);
			return;
		}

		if (!token) {
			setState('error');
			setError('Missing GitHub authentication token.');
			return;
		}
		loginWithToken(token); // Perform token-based login
	}, [token, errorParam]); // Only depend on token and errorParam, not the full searchParams object
	useEffect(()=>{
		if(user){
            if (token && searchParams.get('signup_completed') === '1') {
                trackConversion('signup_completed', token);
            }
			setUserInfo(user);
			setState('success');

			setTimeout(() => {
				const returnTo = sessionStorage.getItem('github_oauth_return_to') || '/profile';
				sessionStorage.removeItem('github_oauth_return_to');
				navigate(returnTo);
			}, 2000);
		}
	},[user])
	const handleRetry = () => {
		if(!isBrowser) return;
		window.location.reload()
	};
	const handleGoBack = () => (navigate('/'),open('/login'))

	const renderContent = () => {
		switch (state) {
			case 'loading':
				return (
					<motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
						<div className="flex justify-center mb-6">
							<div className="relative">
								<Github className="h-16 w-16 text-gray-400" />
								<Loader2 className="h-6 w-6 text-primary-600 animate-spin absolute -bottom-1 -right-1" />
							</div>
						</div>
						<h2 className="text-2xl font-bold mb-2 dark:text-white text-gray-900">Connecting to GitHub</h2>
						<p className="text-gray-600 dark:text-gray-400">Please wait while we complete your authentication...</p>
						<div className="mt-6 flex justify-center space-x-1">
							<div className="w-2 h-2 bg-primary-600 rounded-full animate-bounce" />
							<div className="w-2 h-2 bg-primary-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
							<div className="w-2 h-2 bg-primary-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
						</div>
					</motion.div>
				);

			case 'success':
				return (
					<motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
						<div className="flex justify-center mb-6">
							<div className="relative">
								<div className="h-16 w-16 bg-success-100 dark:bg-success-900/20 rounded-full flex items-center justify-center">
									<CheckCircle className="h-10 w-10 text-success-600" />
								</div>
								<div className="absolute -bottom-1 -right-1 h-6 w-6 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center">
									<Github className="h-4 w-4 text-gray-600 dark:text-gray-400" />
								</div>
							</div>
						</div>
						<h2 className="text-2xl font-bold dark:text-white text-gray-900 mb-2">Successfully Connected!</h2>
						<p className="text-gray-600 dark:text-gray-400 mb-4">
							Welcome to OpenBeam, {userInfo?.name || 'GitHub User'}!
						</p>
						{userInfo && (
							<div className="flex items-center justify-center space-x-3 mb-6">
								<LazyLoadImage src={userInfo.profileImage} alt={userInfo.name} className="h-12 w-12 rounded-full" effect='blur' />
								<div className="text-left">
									<p className="text-sm font-medium dark:text-white text-gray-900">{userInfo.name}</p>
									<p className="text-xs dark:text-gray-400 text-gray-500">@{userInfo.username || 'github-user'}</p>
								</div>
							</div>
						)}
						<p className="text-sm text-gray-500 dark:text-gray-400">Redirecting you to your dashboard...</p>
					</motion.div>
				);

			case 'error':
				return (
					<motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
						<div className="flex justify-center mb-6">
							<div className="h-16 w-16 bg-error-100 dark:bg-error-900/20 rounded-full flex items-center justify-center">
								<XCircle className="h-10 w-10 text-error-600" />
							</div>
						</div>
						<h2 className="text-2xl font-bold dark:text-white text-gray-900 mb-2">Authentication Failed</h2>
						<p className="text-gray-600 dark:text-gray-400 mb-6">{error}</p>
						<div className="space-y-3">
							<Button fullWidth onClick={handleRetry} leftIcon={<Github className="h-5 w-5" />}>
								Try Again
							</Button>
							<Button variant="outline" fullWidth onClick={handleGoBack}>
								Back to Login
							</Button>
						</div>
					</motion.div>
				);

			default:
				return null;
		}
	};

	return (
		<div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
			<div className="sm:mx-auto sm:w-full sm:max-w-md">
				<div className="flex justify-center">
					<Github className="h-8 w-8 text-primary-600 dark:text-primary-400 mr-2" />
					<span className="text-2xl font-bold dark:text-white text-gray-900">OpenBeam</span>
				</div>
			</div>

			<div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
				<Card>
					<CardHeader>
						<CardTitle className="text-center">GitHub Authentication</CardTitle>
					</CardHeader>
					<CardContent className="py-8">{renderContent()}</CardContent>
				</Card>

				<div className="mt-6 text-center">
					<p className="text-xs text-gray-500 dark:text-gray-400">
						Your GitHub credentials are never stored. We only access your public profile information.
					</p>
				</div>
			</div>

			<div className="fixed inset-0 -z-10 overflow-hidden">
				<div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(59,130,246,0.1)_1px,transparent_0)] [background-size:20px_20px]" />
			</div>
		</div>
	);
};
