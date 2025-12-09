import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux';
import logger from '../utils/logger.utils';
import axiosInstance from '../utils/axiosInstance';
import { getErrorsLog } from '../store-slice/dashboard-slice';

const ErrorVisualizePage = () => {
  const { errorsLogs, isLoading, error, logsPagination } = useSelector((state) => state.dashboard);
  const dispatch = useDispatch();
  const [activeFile, setActiveFile] = useState(null);
  const [fileContent, setFileContent] = useState('');
  const [contentLoading, setContentLoading] = useState(false);
  const [contentError, setContentError] = useState(null);
  const [page, setPage] = useState(1);
  const limit = 10;

  useEffect(() => {
    dispatch(getErrorsLog({ page, limit }));
  }, [dispatch, page]);

  const loadFile = async (file) => {
    try {
      setActiveFile(file?.name);
      setContentLoading(true);
      setContentError(null);
      setFileContent('');

      // Use raw=true to stream decompressed text for .log.gz
      const url = `/admin/dashboard/logs/${encodeURIComponent(file.name)}?raw=true`;
      const res = await axiosInstance.get(url, { responseType: 'text' });
      setFileContent(typeof res.data === 'string' ? res.data : JSON.stringify(res.data, null, 2));
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || 'Failed to load log file';
      setContentError(msg);
      logger.error('Log load error:', msg);
    } finally {
      setContentLoading(false);
    }
  };

  const nextPage = () => {
    if (logsPagination?.page < logsPagination?.totalPages) setPage((p) => p + 1);
  };
  const prevPage = () => {
    if (logsPagination?.page > 1) setPage((p) => p - 1);
  };

  logger.log('Error Logs:', errorsLogs);

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold mb-3">Error Logs</h1>

      {isLoading && <div className="text-sm text-gray-600">Loading logs…</div>}
      {error && <div className="text-sm text-red-600">Error: {error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Files list */}
        <div className="border rounded-md p-3 bg-white">
          <h2 className="text-sm font-medium mb-2">Files</h2>

          <div className="space-y-2 max-h-[60vh] overflow-auto">
            {(errorsLogs || []).map((f) => (
              <button
                key={f.name}
                onClick={() => loadFile(f)}
                className={`w-full text-left px-2 py-2 rounded border ${
                  activeFile === f.name ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
                }`}
                title={f.name}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-mono truncate">{f.name}</span>
                  <span className="ml-2 text-[11px] text-gray-500">
                    {f.compressed ? 'gz' : 'txt'} · {(f.size / 1024).toFixed(1)} KB
                  </span>
                </div>
                <div className="text-[11px] text-gray-500">
                  {new Date(f.modifiedAt).toLocaleString()}
                </div>
              </button>
            ))}
            {!errorsLogs?.length && !isLoading && (
              <div className="text-sm text-gray-500">No log files found.</div>
            )}
          </div>

          {/* Pagination controls */}
          <div className="mt-3 flex items-center justify-between">
            <button
              onClick={prevPage}
              disabled={logsPagination?.page <= 1}
              className="px-3 py-1 text-sm rounded border border-gray-300 disabled:opacity-50"
            >
              Prev
            </button>
            <div className="text-xs text-gray-600">
              Page {logsPagination?.page} of {logsPagination?.totalPages} · {logsPagination?.total} files
            </div>
            <button
              onClick={nextPage}
              disabled={logsPagination?.page >= logsPagination?.totalPages}
              className="px-3 py-1 text-sm rounded border border-gray-300 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
        {/* Viewer */}
        <div className="md:col-span-2 border rounded-md bg-white">
          <div className="flex items-center justify-between px-3 py-2 border-b">
            <div className="text-sm">
              {activeFile ? (
                <>Viewing: <span className="font-mono">{activeFile}</span></>
              ) : (
                'Select a log file to view'
              )}
            </div>
            {activeFile && (
              <a
                className="text-sm text-blue-600 hover:underline"
                href={`/admin/dashboard/logs/${encodeURIComponent(activeFile)}?download=true`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Download
              </a>
            )}
          </div>
          <div className="p-3">
            {contentLoading && <div className="text-sm text-gray-600">Loading file…</div>}
            {contentError && <div className="text-sm text-red-600">Error: {contentError}</div>}
            {!contentLoading && !contentError && activeFile && (
              <pre className="text-xs font-mono whitespace-pre-wrap break-words max-h-[70vh] overflow-auto">
                {fileContent}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ErrorVisualizePage;
