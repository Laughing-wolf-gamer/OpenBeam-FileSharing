import React from 'react';
import clsx from 'clsx';

export const ProgressBar = ({ value = 0, className = '' }) => {
	const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));

	return (
		<div className={clsx('relative w-full', className)}>
			<div className="mb-1 flex items-center justify-between text-xs font-medium text-gray-700 dark:text-gray-300">
				<span>Progress</span>
				<span className="tabular-nums text-[11px] text-gray-500 dark:text-gray-400">{clamped}%</span>
			</div>
			<div className="w-full h-2 rounded-full bg-gray-200/80 dark:bg-gray-800/80 overflow-hidden shadow-inner">
				<div
					className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-indigo-500 to-sky-500 transition-[width] duration-400 ease-out"
					style={{ width: `${clamped}%` }}
				/>
			</div>
		</div>
	);
};
