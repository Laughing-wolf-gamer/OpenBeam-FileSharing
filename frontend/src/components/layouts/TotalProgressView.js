export default function TotalProgressView({ value = 0, compact = false, showLabel = true, className = '' }) {
	const pct = Math.max(0, Math.min(100, value));

	return (
		<div
			className={`relative w-full overflow-hidden rounded-full shadow-inner ${
				compact ? 'h-2' : 'h-4'
			} bg-gray-200 dark:bg-gray-800 ${className}`}
		>
			{/* Animated striped background */}
			<div
				className="absolute inset-0 bg-[linear-gradient(45deg,rgba(255,255,255,0.2)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.2)_50%,rgba(255,255,255,0.2)_75%,transparent_75%,transparent)] bg-[length:1rem_1rem] animate-move-stripes"
				style={{
					transform: `translateX(-${(100 - pct) / 2}%)`,
					clipPath: `inset(0 ${100 - pct}% 0 0 round 9999px)`,
				}}
			/>

			{/* 🌿 Blue-Green Gradient Fill */}
			<div
				className="absolute inset-0 bg-gradient-to-r from-teal-500 via-emerald-500 to-blue-600 transition-all duration-300 ease-out"
				style={{ clipPath: `inset(0 ${100 - pct}% 0 0 round 9999px)` }}
			/>

			{/* Optional percentage label */}
			{!compact && showLabel && (
				<span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-white drop-shadow">
					{pct}%
				</span>
			)}
		</div>
	);
}
