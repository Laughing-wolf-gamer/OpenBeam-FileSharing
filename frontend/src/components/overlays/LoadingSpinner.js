const LoadingSpinner = ({ text = "Loading..." }) => {
	return (
		
		<div className="flex flex-col bg-gray-50 dark:bg-gray-900 items-center justify-center min-h-screen py-6">
			<div className="relative">
				<div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-300 border-t-primary-600 dark:border-primary-900 dark:border-t-primary-400"></div>
				<div className="absolute inset-0 flex items-center justify-center">
					<svg className="h-6 w-6 text-primary-600 dark:text-primary-400 opacity-70" fill="none" viewBox="0 0 24 24">
						<circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
						<path d="M12 2v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
					</svg>
				</div>
			</div>
			<span className="mt-4 text-sm text-gray-600 dark:text-white animate-pulse">{text}</span>
		</div>
	)
}

export default LoadingSpinner;
