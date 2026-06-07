import React, { memo } from 'react';

const FeatureCard = ({ feature }) => {
	const hasImage = !!feature.videoUrlTemplate;
	const hasVideo = !!feature.videoUrl;

	return (
		<div className="rounded-lg bg-gray-50 dark:bg-gray-900">
			<div className="px-5 py-6">

				{(hasImage || hasVideo) && (
					<div className="w-full h-52 mb-4 overflow-hidden rounded-md bg-gray-200 dark:bg-gray-800">

						{hasImage && (
							<img
								src={feature.videoUrlTemplate}
								alt={feature.title}
								loading="lazy"
								decoding="async"
								className="w-full h-full object-cover"
							/>
						)}

						{hasVideo && (
							<video
								src={feature.videoUrl}
								muted
								playsInline
								preload="none"
								className="w-full h-full object-cover hidden hover:block"
							/>
						)}

					</div>
				)}
				{/* TEXT */}
				<h3 className="text-lg font-medium text-gray-900 dark:text-white">
					{feature.title}
				</h3>

				<p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
					{feature.description}
				</p>

			</div>
		</div>
	);
};

export default memo(FeatureCard);