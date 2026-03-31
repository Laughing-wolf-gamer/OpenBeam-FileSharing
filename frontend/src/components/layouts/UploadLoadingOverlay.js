import React from 'react';
import TotalProgressView from './TotalProgressView';
import { useUploading } from '../../contexts/UploadingContext';

const UploadLoadingOverlay = ({
    uploading,
    isFullLoading,
    totalProgress,
    className
}) => {
	const{ Elapsed,Speed} = useUploading();
    if (!(uploading || isFullLoading)) return null;
    return (
        <div
            className={`absolute inset-0 z-20 bg-white/60 dark:bg-gray-900/60 backdrop-blur-sm pointer-events-auto overflow-y-auto ${className}`}
        >
            {/* Sticky container */}
            <div className="sticky top-1/2 -translate-y-1/2 flex justify-center">
                <div className="text-center">
                    <div className="inline-flex items-center gap-3">
                        <svg
                            className="animate-spin h-6 w-6 text-indigo-600"
                            viewBox="0 0 24 24"
                            fill="none"
                        >
                            <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                            />
                            <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                            />
                        </svg>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            Uploading – Please wait
                        </span>
                    </div>
					{Speed && (
						<div className="mt-2 text-sm text-gray-600 dark:text-gray-300">
							Speed: {Speed}
						</div>
					)}
					{Elapsed && (
						<div className="mt-1 text-sm text-gray-600 dark:text-gray-300">
							Elapsed Time: {Elapsed}
						</div>
					)}

                    {typeof totalProgress === 'number' && (
                        <div className="mt-3 w-64 mx-auto">
							<TotalProgressView
								showLabel={true}
								className="bg-gray-200 dark:bg-gray-700 p-3 rounded-lg"
								value={totalProgress} 
							/>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default UploadLoadingOverlay;
