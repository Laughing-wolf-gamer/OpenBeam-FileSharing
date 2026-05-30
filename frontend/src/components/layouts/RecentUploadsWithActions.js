import { useCallback, memo, useMemo } from 'react'
import { motion } from 'framer-motion';
import { Download, FileUp, RefreshCcw, Share2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { useExpirationCountdown } from '../../hooks/useExpirationCountdown';
import { useDispatch, useSelector } from 'react-redux';
import { deleteUploads, deleteUploadUnique, removeFileById } from '../../store-slice/upload-slice';
import { getTimeAgo } from '../../config';
import { isBrowser } from '../../utils/browser';
import logger from '../../utils/logger.utils';
import { useAuth } from '../../contexts/AuthContext';
import { useRef } from 'react';

const RecentUploadsWithActions = ({ file,isSelected, onSelect,onCopy, onReplace, canReplace }) => {
    const dispatch = useDispatch();
	const{
		user
	} = useAuth();
    const fileInputRef = useRef(null);
    const replacingState = useSelector((state) => state.uploads?.replaceProgressByFileId?.[file?.fileId]);
    const replacingProgress = replacingState?.progress ?? 0;
    const replacing = replacingProgress > 0 && replacingProgress < 100;
    const expirationText = useExpirationCountdown(file?.expiresAt);
    const isExpired = useMemo(() => expirationText === 'Expired', [expirationText]);
    const visitDownloadPage = () => {
		if(isBrowser){
        	window.open(`/download/${file.fileId}`, '_blank', 'noopener,noreferrer');
		}
    };

    const handleCopy = useCallback((e) => {
        e.stopPropagation();
		onCopy(file.fileId);
    }, [file?.fileId, onCopy]);

    const handleDownload = useCallback(async(e) => {
        e.stopPropagation();
		if(isExpired){
			try {
				if (user) {
					await dispatch(deleteUploads(file.fileId)).unwrap();
				} else {
					await dispatch(deleteUploadUnique(file.fileId)).unwrap();
				}
				dispatch(removeFileById(file.fileId));
			} catch (error) {
				logger.error("Error deleting expired file:", error);
			}
			return;
		}
        visitDownloadPage();
    }, [visitDownloadPage,isExpired, file.fileId, user, dispatch]);    

    const triggerReplace = useCallback((e) => {
        e.stopPropagation();
        if (!canReplace) return;
        fileInputRef.current?.click();
    }, [canReplace]);

    const handleReplacePick = useCallback((e) => {
        e.stopPropagation();
        const picked = e.target.files?.[0];
        if (!picked || !onReplace) return;
        onReplace(file.fileId, picked);
        e.target.value = '';
    }, [file.fileId, onReplace]);

    return (
        <div
            className={`flex flex-col md:flex-row items-start gap-4 md:items-center transition-all duration-200 hover:translate-x-1
				${isSelected ? 'border-blue-500 border-[0.5px] dark:border-blue-700' : 'dark:border dark:border-gray-50'} 
				justify-between p-3 hover:cursor-pointer bg-gray-100 dark:bg-gray-700 rounded-lg`
			}
            onClick={() => onSelect?.(file.fileId)}
        >
            <div className="flex flex-1 items-center">
                <FileUp className="h-5 w-5 text-gray-500 dark:text-gray-400 mr-3" />
                <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {file?.filename.length > 20 ? `${file?.filename.substring(0, 20)}...` : file?.filename}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {getTimeAgo(file?.createdAt)}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {expirationText}
                    </p>
                </div>
            </div>
            <div className='gap-3 flex flex-col w-full md:w-min'>
                <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={handleReplacePick}
                />
                <Button
                    onClick={triggerReplace}
                    variant="outline"
                    size="sm"
                    disabled={!canReplace || isExpired || replacing}
                    leftIcon={<RefreshCcw className="h-4 w-full flex" />}
                    className={`bg-orange-500 dark:bg-white text-white dark:text-gray-700 hover:text-gray-600 text-center`}
                >
                    {replacing ? `Replacing ${replacingProgress}%` : 'Replace'}
                </Button>
                <Button
                    onClick={handleDownload}
                    variant="outline" 
                    size="sm" 
                    leftIcon={<Download className="h-4 w-full flex" />}
					className={`bg-blue-500 dark:bg-white text-white dark:text-gray-700 hover:text-gray-600 text-center`}
                >
                    Download
                </Button>
                <Button
                    onClick={handleCopy}
                    variant="outline" 
                    size="sm" 
                    leftIcon={<Share2 className="h-4 w-full flex" />}
					className={`bg-green-500 dark:bg-white text-white dark:text-gray-700 hover:text-gray-600 text-center`}
                >
                    Share
                </Button>
                {replacing && (
                    <div className="w-full">
                        <div className="h-2 w-full rounded bg-gray-300 dark:bg-gray-600 overflow-hidden">
                            <div
                                className="h-full bg-orange-500 transition-all duration-200"
                                style={{ width: `${replacingProgress}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

export default memo(RecentUploadsWithActions);
