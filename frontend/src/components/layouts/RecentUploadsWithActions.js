import { useCallback, memo, useMemo } from 'react'
import { motion } from 'framer-motion';
import { Download, FileUp, Share2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { useExpirationCountdown } from '../../hooks/useExpirationCountdown';
import { useDispatch } from 'react-redux';
import { fetchShareFile, removeFileById } from '../../store-slice/upload-slice';
import { getTimeAgo } from '../../config';
import { isBrowser } from '../../utils/browser';
import logger from '../../utils/logger.utils';

const RecentUploadsWithActions = ({ file, index, onSelect,onCopy, selectedFiles }) => {
    const dispatch = useDispatch();
    const expirationText = useExpirationCountdown(file?.expiresAt);
	const isSelected = useMemo(() => selectedFiles?.includes(file.fileId), [selectedFiles, file.fileId]);
    const isExpired = useMemo(() => expirationText === 'Expired', [expirationText]);
    const visitDownloadPage = useCallback(() => {
		if(isBrowser){
        	window.open(`/download/${file.fileId}`, '_blank');
		}
    }, [file.fileId]);

    const handleCopy = useCallback(async (e) => {
        e.stopPropagation();
		try {
			await dispatch(fetchShareFile(file.fileId)).unwrap();
		} catch (error) {
			logger.error("Error copying file ID:", error);
		}finally{
        	onCopy(file.fileId);
		}
    }, [file?.fileId]);

    const handleDownload = useCallback((e) => {
        e.stopPropagation();
		if(isExpired){
			dispatch(removeFileById(file.fileId));
			return;
		}
        visitDownloadPage();
    }, [visitDownloadPage,isExpired]);

    const handleSelect = useCallback(() => {
        onSelect?.(file.fileId);
    }, [file.fileId]);

    

    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            className={`flex flex-col md:flex-row items-start gap-4 md:items-center 
				${isSelected ? 'border-blue-500 border-[0.5px] dark:border-blue-700' : 'dark:border dark:border-gray-50'} 
				justify-between p-3 hover:cursor-pointer bg-gray-100 dark:bg-gray-700 rounded-lg`
			}
            onClick={handleSelect}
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
            </div>
        </motion.div>
    )
}

export default memo(RecentUploadsWithActions);
