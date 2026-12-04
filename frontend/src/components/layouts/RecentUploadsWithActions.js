import { useCallback, memo, useMemo } from 'react'
import { Crown, Download, FileUp, RefreshCcw, Share2, Sparkles, Lock } from 'lucide-react';
import { Button } from '../ui/Button';
import { useExpirationCountdown } from '../../hooks/useExpirationCountdown';
import { useDispatch, useSelector } from 'react-redux';
import { deleteUploads, deleteUploadUnique, removeFileById } from '../../store-slice/upload-slice';
import { getTimeAgo } from '../../config';
import { isBrowser } from '../../utils/browser';
import logger from '../../utils/logger.utils';
import { useAuth } from '../../contexts/AuthContext';
import { useAuthOverlay } from '../overlays/AuthOverlay';
import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../hooks/use-toast';
import { SUBSCRIPTION_FEATURES, hasSubscriptionFeature } from '../../utils/subscriptionEntitlements';

const RecentUploadsWithActions = ({ file,isSelected, onSelect,onCopy, onReplace, canReplace }) => {
    const dispatch = useDispatch();
	const navigate = useNavigate();
	const{
		user
	} = useAuth();
	const { open } = useAuthOverlay();
    const fileInputRef = useRef(null);
    const replacingState = useSelector((state) => state.uploads?.replaceProgressByFileId?.[file?.fileId]);
    // Check if user has premium feature for file replace
    const hasPremiumReplace = hasSubscriptionFeature(user, SUBSCRIPTION_FEATURES.FILE_REPLACE_KEEP_LINK);
    const replacingProgress = replacingState?.progress ?? 0;
    const replacing = replacingProgress > 0 && replacingProgress < 100;
    const expirationText = useExpirationCountdown(file?.expiresAt);
	const {toast} = useToast();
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

		if (!user) {
			open('login', 'Sign in to access your upload. Keeping the same link when you replace a file requires a premium subscription.');
			return;
		}

		if (!hasPremiumReplace) {
			navigate('/pricing?feature=file-replace');
			return;
		}

		if (!canReplace){
			toast({
				title:"Canno Replace",
				description:"Please log in to create a branded link",
				variant:"destructive"
			})
			return;
		};

		fileInputRef.current?.click();
	}, [user, open, hasPremiumReplace, navigate, canReplace]);

    const handleReplacePick = useCallback((e) => {
        e.stopPropagation();
        const picked = e.target.files?.[0];
        if (!picked || !onReplace) return;
        onReplace(file.fileId, picked);
        e.target.value = '';
    }, [file.fileId, onReplace]);

    return (
        <div
			className={`
				group
				flex flex-col
				gap-2
				p-3
				rounded-xl
				border
				transition-all duration-200
				hover:shadow-md
				hover:-translate-y-[1px]
				cursor-pointer
				${
					isSelected
						? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20'
						: 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'
				}
			`}
			onClick={() => onSelect?.(file.fileId)}
		>
			<input
				ref={fileInputRef}
				type="file"
				className="hidden"
				onChange={handleReplacePick}
			/>

			{/* FILE INFO */}
			<div className="flex items-center gap-3">
				<div
					className="
						flex-shrink-0
						w-9 h-9
						rounded-lg
						bg-blue-100
						dark:bg-blue-900/30
						flex items-center justify-center
					"
				>
					<FileUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
				</div>

				<div className="flex-1 min-w-0">
					<div className="flex items-center gap-2">
						<h3 className="text-sm font-medium text-gray-900 dark:text-white truncate">
							{file?.filename}
						</h3>

						{hasPremiumReplace && (
							<span
								className="
									px-1.5 py-0.5
									rounded-full
									text-[9px]
									font-bold
									uppercase
									bg-gradient-to-r
									from-yellow-400
									to-orange-500
									text-white
								"
							>
								PRO
							</span>
						)}
					</div>

					<div className="flex flex-wrap gap-1 text-[11px] text-gray-500 dark:text-gray-400">
						<span>{getTimeAgo(file?.createdAt)}</span>
						<span>•</span>
						<span>{expirationText}</span>
					</div>
				</div>
			</div>

			{/* PREMIUM REPLACE */}
			<Button
				onClick={triggerReplace}
				disabled={isExpired || replacing}
				className={`
					relative
					overflow-hidden
					border-0
					w-full
					py-2.5
					rounded-lg
					transition-all
					duration-300
					${
						hasPremiumReplace
							? `
								bg-gradient-to-r
								from-amber-400
								via-yellow-500
								to-orange-500
								text-white
								shadow-md
								shadow-yellow-500/20
							`
							: `
								bg-gradient-to-r
								from-slate-900
								via-amber-950
								to-yellow-900
								text-amber-50
							`
					}
				`}
			>
				<div
					className="
						absolute inset-0
						bg-gradient-to-r
						from-transparent
						via-white/20
						to-transparent
						-translate-x-full
						group-hover:translate-x-full
						transition-transform
						duration-1000
					"
				/>

				<div className="relative flex items-center justify-center gap-2">
					{hasPremiumReplace ? (
						<Crown className="h-4 w-4" />
					) : (
						<Lock className="h-4 w-4" />
					)}

					<div className="text-left">
						<div className="text-xs font-semibold leading-tight">
							{replacing
								? `Replacing ${replacingProgress}%`
								: hasPremiumReplace
									? 'Replace File'
									: 'Unlock Replace'}
						</div>

						{!replacing && (
							<div className="text-[10px] opacity-80 leading-tight">
								Keep same link
							</div>
						)}
					</div>

					<Sparkles className="h-3 w-3 opacity-80" />
				</div>
			</Button>

			{/* REPLACE PROGRESS */}
			{replacing && (
				<div className="w-full">
					<div className="h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
						<div
							className="
								h-full
								bg-gradient-to-r
								from-yellow-400
								to-orange-500
								transition-all
								duration-300
							"
							style={{
								width: `${replacingProgress}%`,
							}}
						/>
					</div>
				</div>
			)}

			{/* ACTION BUTTONS */}
			<div className="grid grid-cols-2 gap-2">
				<Button
					size="sm"
					onClick={handleDownload}
					variant="outline"
					leftIcon={<Download className="h-3.5 w-3.5" />}
					className="
						w-full
						bg-blue-600
						hover:bg-blue-700
						border-blue-600
						text-white
						text-xs
					"
				>
					Download
				</Button>

				<Button
					size="sm"
					onClick={handleCopy}
					variant="outline"
					leftIcon={<Share2 className="h-3.5 w-3.5" />}
					className="
						w-full
						bg-green-600
						hover:bg-green-700
						border-green-600
						text-white
						text-xs
					"
				>
					Share
				</Button>
			</div>

			{!hasPremiumReplace && !isExpired && (
				<div
					className="
						rounded-lg
						border
						border-amber-200
						dark:border-amber-900
						bg-amber-50
						dark:bg-amber-950/20
						px-2
						py-1.5
						text-[11px]
						text-amber-700
						dark:text-amber-300
					"
				>
					🔒 Keep the same share link when updating files.
				</div>
			)}
		</div>
    )
}

export default RecentUploadsWithActions;
