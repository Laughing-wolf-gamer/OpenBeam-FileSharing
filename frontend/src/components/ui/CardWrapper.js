import React from "react";

const CardWrapper = ({ title, subtitle, icon, children, className = "" }) => {
	return (
		<div className="relative max-w-md mx-auto mt-12">
			
			<div className="absolute inset-0 bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-pink-500/20 blur-2xl opacity-60 rounded-2xl"></div>

			<div className="relative backdrop-blur-xl bg-white/80 dark:bg-gray-900/80 border border-gray-200/70 dark:border-gray-700/70 rounded-2xl shadow-xl p-6 sm:p-8 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
				
				{(title || subtitle || icon) && (
					<div className="flex flex-col items-center text-center mb-6">
						
						{icon && (
							<div className="mb-3 p-3 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 text-white shadow-md">
								{icon}
							</div>
						)}

						{title && (
							<h2 className="text-2xl sm:text-3xl font-semibold text-gray-900 dark:text-white tracking-tight">
								{title}
							</h2>
						)}

						{subtitle && (
							<p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
								{subtitle}
							</p>
						)}
					</div>
				)}

				<div className="h-px w-full bg-gradient-to-r from-transparent via-gray-300 dark:via-gray-700 to-transparent mb-6"></div>

				<div className={`space-y-4 ${className}`}>
					{children}
				</div>
			</div>
		</div>
	);
};

export default CardWrapper;