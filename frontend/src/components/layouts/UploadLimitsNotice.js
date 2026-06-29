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
	onPurchaseTokens,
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
	
	const hasEnoughTokens =
		!user ||
		Number(authenticated?.user?.tokenBalance ?? 0) >=
			Number(estimate?.estimatedRequiredTokens ?? 0);

	const requiredTokens = Number(estimate?.estimatedRequiredTokens ?? 0);
	const currentTokens = Number(authenticated?.user?.tokenBalance ?? 0);
	const missingTokens = Math.max(requiredTokens - currentTokens, 0);

    return (
	<div className="mt-3 overflow-hidden rounded-2xl border border-primary-200/70 dark:border-primary-500/20 bg-gradient-to-br from-primary-50 via-white to-violet-50 dark:from-primary-950/30 dark:via-gray-900/50 dark:to-violet-950/20 shadow-sm">
		<div className="px-4 py-3">
			<div className="flex items-start justify-between gap-3">
				<div>
					<p className="text-sm font-bold text-gray-900 dark:text-white">
						Upload Estimate
					</p>

					<p className="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
						We calculated your upload cost before you start.
					</p>
				</div>

				<span className="shrink-0 rounded-full bg-white/80 dark:bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-primary-700 dark:text-primary-300">
					Live
				</span>
			</div>

			{!user ? (
				<div className="mt-3 grid gap-2 text-sm text-gray-700 dark:text-gray-300">
					<div className="rounded-xl bg-white/75 dark:bg-white/5 px-3 py-2">
						<p>
							Guest uploads are available, but logged-in users get better limits and token features.
						</p>
					</div>

					<div className="grid grid-cols-2 gap-2">
						<div className="rounded-xl bg-white/75 dark:bg-white/5 px-3 py-2">
							<p className="text-[11px] text-gray-500 dark:text-gray-400">
								Session Limit
							</p>
							<p className="font-bold text-gray-900 dark:text-white">
								{guest.sessionsPerWindow ?? '-'} / {guest.windowHours ?? '-'}h
							</p>
						</div>

						<div className="rounded-xl bg-white/75 dark:bg-white/5 px-3 py-2">
							<p className="text-[11px] text-gray-500 dark:text-gray-400">
								Max Files
							</p>
							<p className="font-bold text-gray-900 dark:text-white">
								{guest.maxFilesPerUpload ?? '-'}
							</p>
						</div>
					</div>
				</div>
			) : (
				<div className="mt-3 space-y-3">
					<div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
						<div className="rounded-xl bg-white/75 dark:bg-white/5 px-3 py-2">
							<p className="text-[11px] text-gray-500 dark:text-gray-400">
								Required
							</p>
							<p className="text-lg font-black text-gray-900 dark:text-white">
								{requiredTokens}
							</p>
						</div>

						<div className="rounded-xl bg-white/75 dark:bg-white/5 px-3 py-2">
							<p className="text-[11px] text-gray-500 dark:text-gray-400">
								Balance
							</p>
							<p className="text-lg font-black text-gray-900 dark:text-white">
								{currentTokens}
							</p>
						</div>

						<div className="rounded-xl bg-white/75 dark:bg-white/5 px-3 py-2">
							<p className="text-[11px] text-gray-500 dark:text-gray-400">
								Per File
							</p>
							<p className="text-lg font-black text-gray-900 dark:text-white">
								{estimate.tokensPerFile ?? 0}
							</p>
						</div>

						<div className="rounded-xl bg-white/75 dark:bg-white/5 px-3 py-2">
							<p className="text-[11px] text-gray-500 dark:text-gray-400">
								Files
							</p>
							<p className="text-lg font-black text-gray-900 dark:text-white">
								{estimate.totalFiles ?? safeTotalFiles}
							</p>
						</div>
					</div>

					{hasEnoughTokens ? (
						<div className="rounded-xl border border-green-200 bg-green-50 dark:border-green-500/20 dark:bg-green-500/10 px-3 py-2">
							<p className="text-sm font-semibold text-green-700 dark:text-green-400">
								You have enough tokens for this upload.
							</p>
						</div>
					) : (
						<div className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-500/10 px-3 py-3">
							<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
								<div>
									<p className="text-sm font-bold text-amber-800 dark:text-amber-300">
										You need {missingTokens} more tokens.
									</p>

									<p className="mt-0.5 text-xs text-amber-700 dark:text-amber-400">
										Purchase tokens to continue this upload without changing your settings.
									</p>
								</div>

								<button
									type="button"
									onClick={onPurchaseTokens}
									className="py-2 rounded-lg bg-gradient-to-r from-primary-500 to-violet-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:scale-[1.02]"
								>
									Buy Tokens
								</button>
							</div>
						</div>
					)}

					<div className="grid gap-1 text-xs text-gray-600 dark:text-gray-400">
						<p>
							Max files per upload:{' '}
							<span className="font-semibold text-gray-900 dark:text-white">
								{authenticated.maxFilesPerUpload ?? '-'}
							</span>
						</p>

						<p>
							Token cost: base{' '}
							<span className="font-semibold text-gray-900 dark:text-white">
								{tokenSystem.baseUploadTokenCost ?? 0}
							</span>{' '}
							+ premium feature{' '}
							<span className="font-semibold text-gray-900 dark:text-white">
								{tokenSystem.premiumFeatureTokenCost ?? 0}
							</span>
						</p>

						<p>
							Premium features:{' '}
							<span className="font-semibold text-gray-900 dark:text-white">
								{Array.isArray(estimate.premiumFeaturesUsed) &&
								estimate.premiumFeaturesUsed.length > 0
									? estimate.premiumFeaturesUsed.join(', ')
									: 'none'}
							</span>
						</p>
					</div>
				</div>
			)}
		</div>
	</div>
);
};

export default UploadLimitsNotice;
