import React from "react";

const SkeletonBlock = ({ className = "" }) => (
	<div
		className={`relative overflow-hidden bg-gray-200 dark:bg-gray-800 rounded ${className}`}
	>
		<div className="absolute inset-0 -translate-x-full animate-[shimmer_1.6s_infinite] bg-gradient-to-r from-transparent via-white/40 to-transparent dark:via-white/10" />
	</div>
);

const AdvanceSkeleton = React.memo(() => {
	return (
		<div className="mt-6 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-md p-5 space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<SkeletonBlock className="h-5 w-48" />
				<SkeletonBlock className="h-5 w-16" />
			</div>

			{/* Toggle rows */}
			<div className="space-y-4">
				{Array.from({ length: 4 }).map((_, i) => (
					<div
						key={i}
						className="flex items-center justify-between"
					>
						<div className="space-y-2">
							<SkeletonBlock className="h-4 w-40" />
							<SkeletonBlock className="h-3 w-56" />
						</div>

						<SkeletonBlock className="h-6 w-11 rounded-full" />
					</div>
				))}
			</div>

			{/* Inputs section */}
			<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
				{Array.from({ length: 4 }).map((_, i) => (
					<div key={i} className="space-y-2">
						<SkeletonBlock className="h-4 w-32" />
						<SkeletonBlock className="h-10 w-full rounded-md" />
					</div>
				))}
			</div>

			{/* Divider */}
			<div className="border-t border-gray-200 dark:border-gray-700" />

			{/* Action buttons */}
			<div className="flex justify-end gap-3">
				<SkeletonBlock className="h-10 w-24 rounded-lg" />
				<SkeletonBlock className="h-10 w-32 rounded-lg" />
			</div>
		</div>
	);
});

AdvanceSkeleton.displayName = "AdvanceSkeleton";

export default AdvanceSkeleton;