import React from "react";

const TextAreaSkeleton = React.memo(() => {
	return (
		<div className="space-y-2 animate-pulse">
			{/* Label */}
			<div className="h-4 w-40 bg-gray-200 dark:bg-gray-800 rounded" />

			{/* Textarea box */}
			<div className="w-full h-24 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 p-3">
				<div className="space-y-2">
					<div className="h-3 w-full bg-gray-200 dark:bg-gray-700 rounded" />
					<div className="h-3 w-5/6 bg-gray-200 dark:bg-gray-700 rounded" />
					<div className="h-3 w-2/3 bg-gray-200 dark:bg-gray-700 rounded" />
				</div>
			</div>
		</div>
	);
});

TextAreaSkeleton.displayName = "TextAreaSkeleton";

export default TextAreaSkeleton;