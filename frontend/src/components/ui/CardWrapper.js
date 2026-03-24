import React from "react";

const CardWrapper = ({ title, children, className = "" }) => (
	<div className="max-w-md mx-auto mt-10 bg-white dark:bg-gray-900 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6 sm:p-8">
		{title && (
			<h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6 text-center">
				{title}
			</h2>
		)}
		<div className={className}>{children}</div>
	</div>
);

export default CardWrapper;