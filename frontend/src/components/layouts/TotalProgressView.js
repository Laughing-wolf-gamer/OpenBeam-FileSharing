import React from "react";

export default function TotalProgressView({ value = 0, compact = false, showLabel = true, className = '' }) {
	const pct = Math.max(0, Math.min(100, value));

	return (
		<div
			className={`relative w-full overflow-hidden rounded-full ${
				compact ? 'h-2' : 'h-5'
			} bg-gradient-to-r from-gray-200 via-gray-100 to-gray-300 dark:from-gray-800 dark:via-gray-900 dark:to-gray-800 dark:border-[0.5px] dark:border-gray-50 shadow-lg ${className}`}
			style={{ boxShadow: '0 2px 8px 0 rgba(0,0,0,0.07)' }}
		>
			{/* Progress Fill */}
			<div
				className="absolute left-0 top-0 h-full transition-all duration-500 ease-in-out"
				style={{
					width: `${pct}%`,
					background: 'linear-gradient(90deg, #06b6d4 0%, #22d3ee 50%, #2563eb 100%)',
					boxShadow: pct > 0 ? '0 0 8px 0 #22d3ee88' : 'none',
					borderRadius: '9999px',
				}}
			/>

			{/* Optional percentage label */}
			{!compact && showLabel && (
				<span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-gray-800 dark:text-white drop-shadow-sm select-none pointer-events-none">
					{pct}%
				</span>
			)}
		</div>
	);
}
