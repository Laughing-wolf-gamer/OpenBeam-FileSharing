import React from 'react';
import { ProgressBar } from '../ui/ProgressBar';

/**
 * Props:
 *  - totalProgress: number (0-100)
 *  - filesCount: number (optional)
 *  - compact: boolean (optional) - smaller height, minimal text
 *  - className: string (optional)
 */
export default function TotalProgressView({ totalProgress = 0, filesCount = 0, compact = false, className = '' }) {
    const pct = Math.max(0, Math.min(100, Number(totalProgress) || 0));
    const showLabel = !compact;

    return (
        <div className={`w-full ${className}`}>
            <div className="flex items-center justify-between gap-3 mb-2">
                {showLabel ? (
                    <div className="text-sm text-gray-700 dark:text-gray-200">
                        {filesCount > 0 ? `${filesCount} file${filesCount > 1 ? 's' : ''} uploading` : 'Upload progress'}
                    </div>
                ) : null}
                <div className="text-sm font-semibold text-gray-800 dark:text-gray-100">{pct}%</div>
            </div>

            <div className={`${compact ? 'h-2' : 'h-3'} w-full rounded-full overflow-hidden bg-gray-100 dark:bg-gray-700`}>
                <ProgressBar value={pct} className="h-full rounded-full" />
            </div>
        </div>
    );
}