import React from 'react';
import clsx from 'clsx'; // Optional, for cleaner class handling

export const ProgressBar = ({ value, className = '' }) => {
	return (
		<div className={clsx("relative w-full", className)}>
			<div className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
				{value}% Complete
			</div>
			<div className="w-full h-[4px] bg-gray-200 dark:bg-gray-700 rounded overflow-hidden">
				<div
					className="h-full bg-green-600 transition-all duration-300 ease-in-out"
					style={{ width: `${value}%` }}
				/>
			</div>
		</div>

	);
};
