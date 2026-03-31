import React from 'react';
import TotalProgressView from './TotalProgressView';
import { useUploading } from '../../contexts/UploadingContext';

const UploadLoadingOverlay = ({
    uploading,
    isFullLoading,
    totalProgress,
    className
}) => {
    const { Elapsed, Speed } = useUploading();

    if (!(uploading || isFullLoading)) return null;

    return (
        <div
            className={`absolute inset-0 z-20 bg-white/60 dark:bg-gray-900/60 backdrop-blur-sm flex items-center justify-center ${className}`}
        >
            {/* Main Card */}
            <div className="w-[320px] p-6 rounded-2xl bg-white dark:bg-gray-800 shadow-xl border border-gray-200 dark:border-gray-700 text-center">
                
                {/* Loader + Title */}
                <div className="flex items-center justify-center gap-3 mb-4">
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
                    <span className="text-base font-semibold text-gray-900 dark:text-gray-100">
                        Uploading...
                    </span>
                </div>

                {/* Progress */}
                {typeof totalProgress === 'number' && (
                    <div className="mb-5">
                        <TotalProgressView
                            showLabel={true}
                            className="bg-gray-100 dark:bg-gray-700 p-3 rounded-lg"
                            value={totalProgress}
                        />
                    </div>
                )}

                {/* Stats Row */}
                {(Speed || Elapsed) && (
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        
                        {Speed && (
                            <div className="p-3 rounded-lg bg-gray-100 dark:bg-gray-700">
                                <div className="text-gray-500 dark:text-gray-400 text-xs">
                                    Speed
                                </div>
                                <div className="font-semibold text-gray-900 dark:text-white">
                                    {Speed}
                                </div>
                            </div>
                        )}

                        {Elapsed && (
                            <div className="p-3 rounded-lg bg-gray-100 dark:bg-gray-700">
                                <div className="text-gray-500 dark:text-gray-400 text-xs">
                                    Time
                                </div>
                                <div className="font-semibold text-gray-900 dark:text-white">
                                    {Elapsed}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default UploadLoadingOverlay;