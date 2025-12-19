import React, { useMemo } from 'react';
import { formatBytes } from '../../config';

const colorForPct = (pct, base = 'blue') => {
  const ok = base === 'emerald' ? 'bg-emerald-500' : base === 'green' ? 'bg-green-500' : 'bg-blue-500';
  const warn = 'bg-amber-500';
  const danger = 'bg-red-500';
  if (pct >= 95) return danger;
  if (pct >= 80) return warn;
  return ok;
};

export default function UploadTotalsBar({
  filesCount = 0,
  totalBytes = 0,
  maxBytes = 0,
  className = '',
  barBaseColor = 'blue',
  showOverLimitHint = true,
  title = 'Files',
}) {
  const usedPct = useMemo(
    () => (maxBytes ? Math.min(100, Math.round((totalBytes / maxBytes) * 100)) : 0),
    [totalBytes, maxBytes]
  );
  const overByBytes = Math.max(0, totalBytes - maxBytes);

  return (
    <div className={`mt-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-white/70 dark:bg-gray-900/40 p-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-800 dark:text-gray-200">
            {title}: {filesCount}
          </span>
        </div>
        <div className="text-gray-700 dark:text-gray-300">
          {formatBytes(totalBytes)} {maxBytes ? <> / <span className="font-medium">{formatBytes(maxBytes)}</span></> : null}
        </div>
      </div>
      {maxBytes > 0 && (
        <>
          <div className="mt-2 h-2 w-full rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${colorForPct(usedPct, barBaseColor)}`}
              style={{ width: `${Math.min(100, usedPct)}%` }}
            />
          </div>
          {showOverLimitHint && overByBytes > 0 && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              Over limit by {formatBytes(overByBytes)}. Remove some files to proceed.
            </p>
          )}
        </>
      )}
    </div>
  );
}