import React from 'react';
import clsx from 'clsx'; // Optional, for cleaner class handling

export const ProgressBar = ({ value, className = '' }) => {
	return (
		<div className={clsx(
			"absolute bottom-0 left-0 w-full h-[4px] bg-gray-200 dark:bg-gray-700 rounded overflow-hidden",
			className
		)}>
			<div
				className="h-full bg-green-600 transition-all duration-300 ease-in-out"
				style={{ width: `${value}%` }}
			/>
		</div>
	);
};
