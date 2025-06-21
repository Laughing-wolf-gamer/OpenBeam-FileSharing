import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Github, CheckCircle, XCircle, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { useAuth } from '../contexts/AuthContext';


export const GitHubCallbackPage = () => {
	const [searchParams] = useSearchParams();
	const navigate = useNavigate();
	const { login } = useAuth();
	const [state, setState] = useState('loading');
	const [error, setError] = useState('');
	const [userInfo, setUserInfo] = useState(null);

	useEffect(() => {
		const handleCallback = async () => {
			try {
				const code = searchParams.get('code');
				const error = searchParams.get('error');
				const errorDescription = searchParams.get('error_description');

				// Handle user cancellation
				if (error === 'access_denied') {
					setState('cancelled');
					setError('GitHub authentication was cancelled');
					return;
				}

				// Handle other errors
				if (error) {
					setState('error');
					setError(errorDescription || 'An error occurred during GitHub authentication');
					return;
				}

				// Handle missing code
				if (!code) {
					setState('error');
					setError('No authorization code received from GitHub');
					return;
				}

				// Exchange code for access token (mock implementation)
				const tokenResponse = await exchangeCodeForToken(code);
				
				if (!tokenResponse.access_token) {
					setState('error');
					setError('Failed to obtain access token from GitHub');
					return;
				}

				// Get user information from GitHub
				const githubUser = await fetchGitHubUser(tokenResponse.access_token);
				setUserInfo(githubUser);

				// Create user account or login
				await login(githubUser.email || `${githubUser.login}@github.local`, 'github-oauth');

				setState('success');

				// Redirect after successful authentication
				setTimeout(() => {
					const returnTo = sessionStorage.getItem('github_oauth_return_to') || '/dashboard';
					sessionStorage.removeItem('github_oauth_return_to');
					navigate(returnTo);
				}, 2000);

			} catch (err) {
				console.error('GitHub OAuth callback error:', err);
				setState('error');
				setError(err instanceof Error ? err.message : 'An unexpected error occurred');
			}
		};

		handleCallback();
	}, [searchParams, navigate, login]);

	// Mock function to exchange code for token
	const exchangeCodeForToken = async (code) => {
		// In a real implementation, this would make a request to your backend
		// which would then exchange the code with GitHub's token endpoint
		
		// Simulate API call delay
		await new Promise(resolve => setTimeout(resolve, 1000));
		
		// Mock successful token response
		return {
			access_token: `mock_token_${code}`,
			token_type: 'bearer',
			scope: 'user:email'
		};
	};

	// Mock function to fetch GitHub user data
	const fetchGitHubUser = async (accessToken) => {
		// In a real implementation, this would make a request to GitHub's API
		
		// Simulate API call delay
		await new Promise(resolve => setTimeout(resolve, 500));
		
		// Mock user data based on common GitHub usernames
		const mockUsers = [
		{
			id: 1,
			login: 'johndoe',
			name: 'John Doe',
			email: 'john.doe@example.com',
			avatar_url: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=1'
		},
		{
			id: 2,
			login: 'janedoe',
			name: 'Jane Doe',
			email: 'jane.doe@example.com',
			avatar_url: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=1'
		},
		{
			id: 3,
			login: 'developer',
			name: 'Alex Developer',
			email: 'alex@example.com',
			avatar_url: 'https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=1'
		}
		];

		// Return a random mock user
		return mockUsers[Math.floor(Math.random() * mockUsers.length)];
	};

	const handleRetry = () => {
		setState('loading');
		window.location.reload();
	};

	const handleGoBack = () => {
		navigate('/login');
	};

	const renderContent = () => {
		switch (state) {
		case 'loading':
			return (
				<motion.div
					initial={{ opacity: 0, scale: 0.9 }}
					animate={{ opacity: 1, scale: 1 }}
					className="text-center"
				>
					<div className="flex justify-center mb-6">
					<div className="relative">
						<Github className="h-16 w-16 text-gray-400" />
						<Loader2 className="h-6 w-6 text-primary-600 animate-spin absolute -bottom-1 -right-1" />
					</div>
					</div>
					<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
					Connecting to GitHub
					</h2>
					<p className="text-gray-600 dark:text-gray-400">
					Please wait while we complete your authentication...
					</p>
					<div className="mt-6">
					<div className="flex justify-center space-x-1">
						<div className="w-2 h-2 bg-primary-600 rounded-full animate-bounce"></div>
						<div className="w-2 h-2 bg-primary-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
						<div className="w-2 h-2 bg-primary-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
					</div>
					</div>
				</motion.div>
			);

		case 'success':
			return (
			<motion.div
				initial={{ opacity: 0, scale: 0.9 }}
				animate={{ opacity: 1, scale: 1 }}
				className="text-center"
			>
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
				<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
				Successfully Connected!
				</h2>
				<p className="text-gray-600 dark:text-gray-400 mb-4">
				Welcome to BeamDrop, {userInfo?.name || 'GitHub User'}!
				</p>
				{userInfo && (
				<div className="flex items-center justify-center space-x-3 mb-6">
					<img
					src={userInfo.avatar_url}
					alt={userInfo.name}
					className="h-12 w-12 rounded-full"
					/>
					<div className="text-left">
					<p className="text-sm font-medium text-gray-900 dark:text-white">
						{userInfo.name}
					</p>
					<p className="text-xs text-gray-500 dark:text-gray-400">
						@{userInfo.login}
					</p>
					</div>
				</div>
				)}
				<p className="text-sm text-gray-500 dark:text-gray-400">
				Redirecting you to your dashboard...
				</p>
			</motion.div>
			);

		case 'error':
			return (
			<motion.div
				initial={{ opacity: 0, scale: 0.9 }}
				animate={{ opacity: 1, scale: 1 }}
				className="text-center"
			>
				<div className="flex justify-center mb-6">
				<div className="h-16 w-16 bg-error-100 dark:bg-error-900/20 rounded-full flex items-center justify-center">
					<XCircle className="h-10 w-10 text-error-600" />
				</div>
				</div>
				<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
				Authentication Failed
				</h2>
				<p className="text-gray-600 dark:text-gray-400 mb-6">
				{error}
				</p>
				<div className="space-y-3">
				<Button
					fullWidth
					onClick={handleRetry}
					leftIcon={<Github className="h-5 w-5" />}
				>
					Try Again
				</Button>
				<Button
					variant="outline"
					fullWidth
					onClick={handleGoBack}
				>
					Back to Login
				</Button>
				</div>
			</motion.div>
			);

		case 'cancelled':
			return (
			<motion.div
				initial={{ opacity: 0, scale: 0.9 }}
				animate={{ opacity: 1, scale: 1 }}
				className="text-center"
			>
				<div className="flex justify-center mb-6">
				<div className="h-16 w-16 bg-warning-100 dark:bg-warning-900/20 rounded-full flex items-center justify-center">
					<AlertCircle className="h-10 w-10 text-warning-600" />
				</div>
				</div>
				<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
				Authentication Cancelled
				</h2>
				<p className="text-gray-600 dark:text-gray-400 mb-6">
				You cancelled the GitHub authentication process.
				</p>
				<div className="space-y-3">
				<Button
					fullWidth
					onClick={() => window.location.href = '/login'}
					leftIcon={<Github className="h-5 w-5" />}
				>
					Try GitHub Login Again
				</Button>
				<Button
					variant="outline"
					fullWidth
					onClick={handleGoBack}
				>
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
			<div className="flex items-center">
				<Github className="h-8 w-8 text-primary-600 dark:text-primary-400 mr-2" />
				<span className="text-2xl font-bold text-gray-900 dark:text-white">BeamDrop</span>
			</div>
			</div>
		</div>

		<div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
			<Card>
			<CardHeader>
				<CardTitle className="text-center">GitHub Authentication</CardTitle>
			</CardHeader>
			<CardContent className="py-8">
				{renderContent()}
			</CardContent>
			</Card>

			{/* Security Notice */}
			<div className="mt-6 text-center">
			<p className="text-xs text-gray-500 dark:text-gray-400">
				Your GitHub credentials are never stored. We only access your public profile information.
			</p>
			</div>
		</div>

		{/* Background Pattern */}
		<div className="fixed inset-0 -z-10 overflow-hidden">
			<div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(59,130,246,0.1)_1px,transparent_0)] [background-size:20px_20px]"></div>
		</div>
		</div>
	);
};