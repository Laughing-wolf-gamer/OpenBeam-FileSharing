import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronRight, FileIcon, X, Trash2, Link as LinkIcon } from 'lucide-react';
import { formatBytes } from '../../utils/fileUtils';
import { ProgressBar } from '../ui/ProgressBar';
import { useUploading } from '../../contexts/UploadingContext';
import logger from '../../utils/logger.utils';
import { useCallback } from 'react';

export default function SelectedFilesList({
    files,
    isExpanded,
    toggleExpand,
    removeFile,
    clearAllFiles,
    shareIds,
    mergeTozipFileIds,
    setMergeToZip
}) {
    const { getFileProgress } = useUploading();

    const handleAddToZipChange = useCallback(async(fileId, isChecked) => {
        if (isChecked) {
            setMergeToZip(prev => (prev.includes(fileId) ? prev : [...prev, fileId]));
        } else {
            setMergeToZip(prev => prev.filter(id => id !== fileId));
        }
    }, [setMergeToZip]);

    // --- Global toggle logic ---
    const allSelected = files.length > 0 && mergeTozipFileIds.length === files.length && files.every(f => mergeTozipFileIds.includes(f.id));

    const partiallySelected = !allSelected && mergeTozipFileIds.length > 0;

    const toggleAllZip = useCallback(() => {
        /* if (allSelected) {
            setMergeToZip([]);
        } else {
            const allIds = files.map(f => f.id);
            setMergeToZip(allIds);
        } */
        if (allSelected) {
            setMergeToZip([]);
        } else {
            const allIds = files.map(f => f.id);
            setMergeToZip(allIds);
        }
    }, [allSelected, files, setMergeToZip]);

    return (
        <div className="w-full mt-4 sm:mt-6 px-2 sm:px-0">
            {/* Header Actions */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-3 gap-2 sm:gap-3">
                <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                    <button
                        type="button"
                        onClick={clearAllFiles}
                        className="flex items-center text-[13px] sm:text-sm text-red-500 hover:text-red-600 dark:hover:text-red-400"
                    >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Clear All
                    </button>

                    {/* Global Add All to ZIP switch */}
                    <button
                        type="button"
                        role="switch"
                        aria-checked={allSelected}
                        aria-label="Add all files to ZIP"
                        onClick={toggleAllZip}
                        className={`relative inline-flex h-6 sm:h-7 w-11 sm:w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500
                            ${allSelected ? 'bg-primary-600'
                                : partiallySelected ? 'bg-green-400'
                                : 'bg-gray-300 dark:bg-gray-700'}`}
                        title={allSelected ? 'Remove all from ZIP' : 'Add all to ZIP'}
                    >
                        <span
                            className={`inline-block h-5 sm:h-6 w-5 sm:w-6 transform rounded-full bg-white shadow transition
                                ${allSelected ? 'translate-x-6 sm:translate-x-6'
                                    : partiallySelected ? 'translate-x-3 sm:translate-x-3.5'
                                    : 'translate-x-1.5 sm:translate-x-1.5'}`}
                        />
                    </button>

                    <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                        {allSelected
                            ? 'All in ZIP'
                            : partiallySelected
                                ? `${mergeTozipFileIds.length}/${files.length} in ZIP`
                                : 'Add All to ZIP'}
                    </span>
                </div>

                <button
                    type="button"
                    onClick={toggleExpand}
                    className="flex items-center group"
                >
                    {isExpanded ? (
                        <ChevronDown className="w-5 h-5 mr-2 text-gray-600 dark:text-gray-400 group-hover:text-black dark:group-hover:text-white" />
                    ) : (
                        <ChevronRight className="w-5 h-5 mr-2 text-gray-600 dark:text-gray-400 group-hover:text-black dark:group-hover:text-white" />
                    )}
                    <h1 className="text-sm sm:text-lg font-medium text-gray-900 dark:text-white">
                        Selected Files ({files.length})
                    </h1>
                </button>
            </div>

            {/* File List */}
            <AnimatePresence initial={false}>
                {isExpanded && (
                    <motion.ul
                        key="file-list"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-x-auto w-full divide-y divide-gray-200 dark:divide-gray-700 overflow-y-auto max-h-[60vh] sm:max-h-[300px]"
                    >
                        {files.map((file) => {
                            const effectiveId = (shareIds && shareIds[file.id]) || file.id;
                            const progress = getFileProgress ? getFileProgress(effectiveId) : 0;
                            const isDone = progress >= 100 && !!(shareIds && shareIds[file.id]);
                            const inZip = Array.isArray(mergeTozipFileIds) && mergeTozipFileIds.includes(file.id);

                            return (
                                <motion.li
                                    key={file.id}
                                    initial={{ opacity: 0, y: -5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -5 }}
                                    transition={{ duration: 0.2 }}
                                    className="py-2 sm:py-3 flex flex-col"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center w-full gap-2 sm:gap-3">
                                        <span className="flex-shrink-0 h-9 w-9 sm:h-10 sm:w-10 rounded bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                                            <FileIcon className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-gray-600 dark:text-gray-400" />
                                        </span>

                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm sm:text-base font-medium text-gray-900 dark:text-white truncate flex items-center gap-2">
                                                <span className="truncate max-w-[160px] sm:max-w-[260px] md:max-w-[360px] lg:max-w-[480px]">
                                                    {file.name}
                                                </span>
                                                {isDone && shareIds[file.id] && (
                                                    <a
                                                        title="Open beam Share Link"
                                                        href={`/share/${shareIds[file.id]}`}
                                                        target="_blank"
                                                        className="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300"
                                                    >
                                                        <LinkIcon className="h-4 w-4" />
                                                    </a>
                                                )}
                                            </p>
                                            <p className="text-[11px] sm:text-xs md:text-sm text-gray-500 dark:text-gray-400">
                                                {formatBytes(file.size)}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap sm:mt-0 mt-1.5">
                                            <div className="flex items-center gap-1.5 sm:gap-2">
                                                <button
                                                    type="button"
                                                    role="switch"
                                                    aria-checked={inZip}
                                                    onClick={() => handleAddToZipChange(file.id, !inZip)}
                                                    className={`relative inline-flex h-5 sm:h-6 w-10 sm:w-11 shrink-0 cursor-pointer rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500
                                                        ${inZip ? 'bg-primary-600' : 'bg-gray-300 dark:bg-gray-700'}`}
                                                    title={inZip ? 'Remove from ZIP' : 'Add to ZIP'}
                                                >
                                                    <span
                                                        className={`pointer-events-none inline-block h-4 w-4 sm:h-5 sm:w-5 transform rounded-full bg-white shadow ring-0 transition
                                                            ${inZip ? 'translate-x-4 sm:translate-x-5' : 'translate-x-1.5 sm:translate-x-1.5'}`}
                                                    />
                                                </button>
                                                <span className="text-[11px] sm:text-xs text-gray-600 dark:text-gray-300">Add to ZIP</span>
                                            </div>

                                            {!isDone && (
                                                <span className="text-[11px] sm:text-xs text-gray-500 dark:text-gray-400 w-10 text-right">{progress}%</span>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => removeFile(file.id)}
                                                className="p-1 rounded-full text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
                                            >
                                                <span className="sr-only">Remove file</span>
                                                <X className="h-5 w-5" />
                                            </button>
                                        </div>
                                    </div>

                                    {progress > 0 && !isDone && (
                                        <ProgressBar className="mt-2 w-full" value={progress} />
                                    )}
                                    {isDone && (
                                        <div className="mt-2 text-[11px] sm:text-xs text-green-600 dark:text-green-400 font-medium">Uploaded</div>
                                    )}
                                </motion.li>
                            );
                        })}
                    </motion.ul>
                )}
            </AnimatePresence>
        </div>
    );
}
