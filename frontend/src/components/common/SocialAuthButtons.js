import { useCallback } from "react";
import { Button } from "../ui/Button";
import logger from "../../utils/logger.utils";
import useGoogleAuth from "../../hooks/useGoogleAuth";
import { useToast } from "../../hooks/use-toast";

const GoogleIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 48 48">
		<path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303A11.994 11.994 0 0 1 12 24c0-6.627 5.373-12 12-12 3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C33.036 6.053 28.736 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.342-.138-2.651-.389-3.917z"/>
		<path fill="#FF3D00" d="M6.306 14.691l6.571 4.819A11.959 11.959 0 0 1 12 24c0 2.09.546 4.053 1.504 5.762l-6.571 4.82A19.924 19.924 0 0 1 4 24c0-3.39.846-6.587 2.306-9.309z"/>
		<path fill="#4CAF50" d="M24 44c4.736 0 9.036-2.053 12.059-5.382l-5.657-5.657C28.843 34.846 26.059 36 24 36c-5.146 0-9.514-3.266-11.163-7.838l-6.571 4.819C9.6 39.313 16.227 44 24 44z"/>
		<path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.08 12.08 0 0 1-4.245 5.961l.003-.002 5.657 5.657C38.929 36.34 44 31.005 44 24c0-1.342-.138-2.651-.389-3.917z"/>
	</svg>
);

const SocialAuthButtons = ({
	allowGit,
	allowGoogle,
	onGithub,
	onGoogle,
	isLoading = false
}) => {
	const { toast } = useToast();

	const responseGoogle = useCallback((authResult) => {
		try {
			if (authResult?.access_token) {
				onGoogle?.(authResult.access_token);
			}
		} catch (error) {
			logger.error("Google login error:", error);
			toast({
				title: 'Google login failed',
				description: 'Something went wrong. Please try again.',
				variant: 'destructive',
			});
		}
	}, [onGoogle, toast]);

	const googleLogin = useGoogleAuth(responseGoogle);

	if (!allowGit && !allowGoogle) return null;

	return (
		<div className="mt-6">
			
			{/* Divider */}
			<div className="flex items-center gap-3 mb-5">
				<div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
				<span className="text-xs text-gray-400 uppercase tracking-wider">
					Or continue with
				</span>
				<div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
			</div>

			{/* Buttons */}
			<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

				{/* GitHub */}
				<button
					type="button"
					disabled={!allowGit || isLoading}
					onClick={allowGit ? onGithub : undefined}
					className="group flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-50"
				>
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="20"
						height="20"
						viewBox="0 0 24 24"
						fill="currentColor"
					>
						<path d="M12 .5C5.73.5.86 5.37.86 11.64c0 4.84 3.14 8.95 7.5 10.4.55.1.75-.24.75-.53v-1.85c-3.05.66-3.7-1.41-3.7-1.41-.5-1.27-1.22-1.61-1.22-1.61-.99-.68.08-.67.08-.67 1.1.08 1.68 1.13 1.68 1.13.97 1.66 2.54 1.18 3.16.9.1-.7.38-1.18.68-1.45-2.43-.28-4.99-1.22-4.99-5.44 0-1.2.43-2.18 1.13-2.95-.11-.28-.49-1.4.11-2.92 0 0 .92-.3 3.02 1.13a10.4 10.4 0 0 1 2.75-.37c.93 0 1.86.12 2.74.37 2.09-1.43 3.01-1.13 3.01-1.13.6 1.52.22 2.64.11 2.92.71.77 1.12 1.75 1.12 2.95 0 4.23-2.57 5.15-5.02 5.42.39.34.73 1.02.73 2.06v3.05c0 .29.2.64.76.53 4.36-1.45 7.49-5.56 7.49-10.4C23.14 5.37 18.27.5 12 .5z"/>
					</svg>
					<span className="text-sm font-medium text-gray-900 dark:text-slate-50">GitHub</span>
				</button>

				{/* Google */}
				<button
					type="button"
					disabled={!allowGoogle || isLoading}
					onClick={allowGoogle ? googleLogin : undefined}
					className="group flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-50"
				>
					<GoogleIcon />
					<span className="text-sm font-medium text-gray-900 dark:text-slate-50">Google</span>
				</button>
			</div>
		</div>
	);
};

export default SocialAuthButtons;