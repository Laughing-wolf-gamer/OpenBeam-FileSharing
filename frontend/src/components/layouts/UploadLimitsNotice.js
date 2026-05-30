import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import axiosInstance from '../../utils/axiosInstance';
import logger from '../../utils/logger.utils';

function buildQuery(params) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '') return;
        query.set(key, String(value));
    });
    return query.toString();
}

const UploadLimitsNotice = ({
    scope = 'file',
    totalFiles = 1,
    deleteAfterDownload = false,
    isLocked = false,
    autoExtend = false,
    requiredAccess = false,
    maxAccesses = '',
    inactivityDays = '',
}) => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [limits, setLimits] = useState(null);

    const safeTotalFiles = useMemo(() => {
        const n = Number.parseInt(totalFiles, 10);
        return Number.isFinite(n) && n > 0 ? n : 1;
    }, [totalFiles]);

    const queryParams = useMemo(() => {
        return {
            scope,
            totalFiles: safeTotalFiles,
            deleteAfterDownload,
            isLocked,
            autoExtend,
            requiredAccess,
            maxAccesses,
            inactivityDays,
        };
    }, [scope, safeTotalFiles, deleteAfterDownload, isLocked, autoExtend, requiredAccess, maxAccesses, inactivityDays]);

    const queryString = useMemo(() => buildQuery(queryParams), [queryParams]);

    useEffect(() => {
        const controller = new AbortController();

        const run = async () => {
            setLoading(true);
            setError('');
            try {
                const response = await axiosInstance.get('/upload-attempts/limits', {
                    params: queryParams,
                    signal: controller.signal,
                });
                const data = response.data;
                if (response.status !== 200) {
                    throw new Error(data?.message || 'Failed to load upload limits');
                }

                setLimits(data);
            } catch (err) {
                if (err?.name === 'AbortError') return;
                setError(err?.message || 'Failed to load upload limits');
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        run();

        return () => controller.abort();
    }, [queryParams, queryString]);

    if (loading && !limits) {
        return (
            <div className="mt-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white/70 dark:bg-gray-900/40 px-3 py-3 text-sm text-gray-600 dark:text-gray-300">
                Loading upload rules...
            </div>
        );
    }

    if (error && !limits) {
        return (
            <div className="mt-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white/70 dark:bg-gray-900/40 px-3 py-3">
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Upload Rules</p>
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
        );
    }

    const guest = limits?.guest || {};
    const authenticated = limits?.authenticated || {};
    const estimate = authenticated?.estimate || {};
    const tokenSystem = authenticated?.tokenSystem || {};

    return (
        <div className="mt-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white/70 dark:bg-gray-900/40 px-3 py-3">
            <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Upload Rules</p>
                <span className="text-xs text-gray-500 dark:text-gray-400">Live estimate</span>
            </div>

            {!user ? (
                <div className="mt-2 grid gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <p>
                        Daily session limit: <span className="font-medium text-gray-900 dark:text-gray-100">{guest.sessionsPerWindow ?? '-'}</span>
                        {' '}every <span className="font-medium text-gray-900 dark:text-gray-100">{guest.windowHours ?? '-'}h</span>
                    </p>
                    <p>
                        Max files per upload: <span className="font-medium text-gray-900 dark:text-gray-100">{guest.maxFilesPerUpload ?? '-'}</span>
                    </p>
                </div>
            ) : (
                <div className="mt-2 grid gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <p>
                        Max files per upload: <span className="font-medium text-gray-900 dark:text-gray-100">{authenticated.maxFilesPerUpload ?? '-'}</span>
                    </p>
                    <p>
                        Token pricing: base <span className="font-medium text-gray-900 dark:text-gray-100">{tokenSystem.baseUploadTokenCost ?? 0}</span>
                        {' '}+ premium feature <span className="font-medium text-gray-900 dark:text-gray-100">{tokenSystem.premiumFeatureTokenCost ?? 0}</span>
                    </p>
                    <p>
                        Folder multiplier: <span className="font-medium text-gray-900 dark:text-gray-100">x{tokenSystem.folderTokenMultiplier ?? 1}</span>
                    </p>
                    <p>
                        Estimated tokens before upload: <span className="font-semibold text-gray-900 dark:text-gray-100">{estimate.estimatedRequiredTokens ?? 0}</span>
                        {' '}({estimate.tokensPerFile ?? 0} per file x {estimate.totalFiles ?? safeTotalFiles} files)
                    </p>
                    <p>
                        Premium features enabled: <span className="font-medium text-gray-900 dark:text-gray-100">{Array.isArray(estimate.premiumFeaturesUsed) && estimate.premiumFeaturesUsed.length > 0 ? estimate.premiumFeaturesUsed.join(', ') : 'none'}</span>
                    </p>
                    {authenticated?.user ? (
                        <p>
                            Your balance: <span className="font-medium text-gray-900 dark:text-gray-100">{authenticated.user.tokenBalance ?? 0}</span>
                            {authenticated.user.isPremium ? ' (premium active)' : ''}
                        </p>
                    ) : null}
                </div>
            )}
        </div>
    );
};

export default UploadLimitsNotice;
