import React from 'react';

const UploadLoadingOverlay = ({ uploading, isFullLoading, totalProgress, className }) => {
    if (!(uploading || isFullLoading)) return null;
    return (
        <div className={`absolute inset-0 z-20 bg-white/60 dark:bg-gray-900/60 backdrop-blur-sm pointer-events-auto flex items-center justify-center min-h-screen ${className}`}>
            <div className="text-center">
                <div className="inline-flex items-center gap-3">
                    <svg className="animate-spin h-6 w-6 text-indigo-600" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                    </svg>
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">Uploading - Please wait</span>
                </div>
                {typeof totalProgress === 'number' && (
                    <div className="mt-3 w-64 mx-auto">
                        <div className="h-2 bg-gray-200 rounded overflow-hidden">
                            <div className="h-full bg-indigo-600" style={{ width: `${totalProgress}%` }} />
                        </div>
                        <div className="text-xs text-gray-600 mt-2">{totalProgress}%</div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default UploadLoadingOverlay;