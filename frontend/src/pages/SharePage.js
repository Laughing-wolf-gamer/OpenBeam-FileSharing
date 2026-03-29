import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Link2, Copy, Check, Share2, Mail, Phone, Download, Clock, File, Sparkles } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../components/ui/Card';
import { formatBytes } from '../utils/fileUtils';
import { useDispatch, useSelector } from 'react-redux';
import { clearError, clearMessage, fetchShareFile, removeFileById, setShareFile, updateLifecycle } from '../store-slice/upload-slice';
import { BrandingCustomizer } from '../components/BrandingCustomizer';
import { useAuth } from '../contexts/AuthContext';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL } from '../config';
import { useSettings } from '../contexts/SettingContext';
import ShareQRCode from '../components/layouts/ShareQRCode';
import { useData } from '../contexts/DataContext';
import { useExpirationCountdown } from '../hooks/useExpirationCountdown';
import UploadFeedbackPopup from '../components/feedback/UploadFeedbackPopup';
import { useAuthOverlay } from '../components/overlays/AuthOverlay';
import logger from '../utils/logger.utils';
import { getOrigin, isBrowser } from '../utils/browser';
import { useToast } from '../hooks/use-toast';

export const SharePage = () => {
	const {open} = useAuthOverlay();
	const [showFeedback, setShowFeedback] = useState(false);
	const [attemptForFeedback, setAttemptForFeedback] = useState(null);
	const{
		seoSettings
	} = useData();
	const { id } = useParams();
	const {user} = useAuth();
	const navigate = useNavigate();
    const [copied, setCopied] = useState(false);
	const{Setting} = useSettings();
    const [lifecycleEdit, setLifecycleEdit] = useState({
        deleteAfterDownload: false,
        deleteAfterFirstView: false,
        maxAccesses: '',
        inactivityDays: '',
        autoExtend: false,
        autoExtendThreshold: 5,
        autoExtendBy: '1d'
    });

    const [brandedLink, setBrandedLink] = useState(null);
    const [brandCopied, setBrandCopied] = useState(false);
	const {shareFile,isLoading:fileLoading,error,message } = useSelector(state => state.uploads);

    const expirationText = useExpirationCountdown(shareFile?.expiresAt);
	const dispatch = useDispatch();
	const{toast} = useToast();

	useEffect(()=>{
        if(shareFile){
            setLifecycleEdit({
                deleteAfterDownload: !!shareFile.deleteAfterDownload,
                deleteAfterFirstView: !!shareFile.deleteAfterFirstView,
                maxAccesses: shareFile.maxAccesses ?? '',
                inactivityDays: shareFile.inactivityDays ?? '',
                autoExtend: !!shareFile.autoExtend,
                autoExtendThreshold: shareFile.autoExtendThreshold ?? 5,
                autoExtendBy: shareFile.autoExtendBy || '1d'
            });
			logger.log('Share file branding preset:', shareFile?.brandingPreset);
			if(shareFile?.brandingPreset){
				setBrandedLink(`${shareFile?.shareUrl}?brand=P${shareFile.brandingPreset._id}`);
			}else{
				setBrandedLink(null);
			}
        }
    },[shareFile]);
	const shareUrl = useMemo(()=>{
		if(shareFile){
			return shareFile.shareUrl;
		}
		return `${getOrigin()}/d/${id}`
	},[id,shareFile]);

	useEffect(()=>{
		if(!isBrowser) return;
		if(expirationText === "Expired"){
			toast({
				title: "Link Expired",
				description: "This share link has expired and the file has been deleted. ",
				variant: "destructive",
			});
			dispatch(removeFileById(id));
			window.location.replace(`${CLIENT_URL}/upload`);
		}
	},[expirationText,isBrowser])

    const submitLifecycle = async () => {
        if(!shareFile) return;
        const payload = {
            ...lifecycleEdit,
            maxAccesses: lifecycleEdit.maxAccesses? Number(lifecycleEdit.maxAccesses): null,
            inactivityDays: lifecycleEdit.inactivityDays? Number(lifecycleEdit.inactivityDays): null,
            autoExtendThreshold: lifecycleEdit.autoExtend ? Number(lifecycleEdit.autoExtendThreshold) : null,
            autoExtendBy: lifecycleEdit.autoExtend ? lifecycleEdit.autoExtendBy : null
        };
        try {
            await dispatch(updateLifecycle({ id: shareFile.fileId, data: payload})).unwrap();
            toast({
                title: "Lifecycle updated",
                description: "The lifecycle settings for this file have been successfully updated.",
                variant: "success",
            });
            dispatch(fetchShareFile(shareFile.fileId));
        }catch(e){
            toast({
                title: "Error",
                description: e?.message || 'Update failed',
                variant: "destructive",
            });
        }
    };
    useEffect(() => {
        if (!id && fileLoading) return;

        // If fetch is complete and shareFile is still null
        if (shareFile === null || shareFile === undefined) {
            const timer = setTimeout(() => {
            	toast({
            		title: "Error",
            		description: "Share file not found or expired",
            		variant: "destructive",
            	});
                navigate('/upload');
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [id,fileLoading, shareFile]);

	
	useEffect(()=>{
		if(id){
			dispatch(fetchShareFile(id));
		}
	},[id])
    useEffect(()=>{
        if(error){
            toast({
                title: "Error",
                description: error,
                variant: "destructive",
            });
            const timer = setTimeout(() => {
                dispatch(clearError());
            }, 3000);
            return ()=> clearTimeout(timer); 
        }
    },[error])
    useEffect(()=>{
        if(message){
            toast({
                title: "Info",
                description: message,
                variant: "info",
            });
            const timer = setTimeout(() => {
                dispatch(clearMessage());
            }, 3000);
            return ()=> clearTimeout(timer); 
        }
    },[message])

	const handleCopy = async (url) => {
		try {
			setCopied(true);
			await navigator.clipboard.writeText(url);
			toast({
				title: "Success",
				description: "Link Copied!",
				variant: "success",
			});
			const userId = user?._id ?? '';
			dispatch(setShareFile({id:shareFile?.fileId,userId}));
		} catch (error) {
			toast("error","Copy failed");
		}finally{
			setTimeout(() => {
				setCopied(false);
			}, 100);
		}
	};
	const handleCopyBrandedLink = useCallback(async(url)=>{
		try {
			setCopied(true);
			await navigator.clipboard.writeText(url);
			toast('success',"Brand Link Copied!");
		} catch (error) {
			toast("error","Brand Link Copy failed");
		}finally{
			setTimeout(() => {
				setCopied(false);
			}, 100);
		}
	},[dispatch, toast]);
	const closeFeedback = () => {
		setShowFeedback(false);
		setAttemptForFeedback(null);
	};
	// Open feedback form
	const openFeedback = () => {
		setAttemptForFeedback({
			_id: '',
			userId: user?._id || user?.id || '',
			shareIds: shareFile?.fileId ? [shareFile.fileId] : [],
		});
		setShowFeedback(true);
	};

	// Auto-open Feedback on page view when share is ready
	/* useEffect(() => {
		if (!shareFile?.fileId) return;
		// prepare attempt and show popup
		setAttemptForFeedback({
			_id: '',
			userId: user?._id || user?.id || '',
			shareIds: [shareFile.fileId],
		});
		setShowFeedback(true);
	}, [shareFile?.fileId]); */

    const handleCopyBranded = async () => {
        if(!brandedLink) return;
		setBrandCopied(true);
        try {
            await navigator.clipboard.writeText(brandedLink);
            toast('success','Branded link copied');
            
        } catch(e){
            toast('error','Failed to copy branded link');
        }finally{
			setTimeout(()=> setBrandCopied(false),100);
		}
    };
	const formatHtmlWithImageResize = (html) => {
        const container = document.createElement('div');
        container.innerHTML = html;
        const images = container.querySelectorAll('img');
        images.forEach(img => {
            img.style.maxWidth = '200px';
            img.style.height = 'auto';
        });
        return container.innerHTML;
    };
	async function handleCopyLink() {
		await navigator.clipboard.writeText(getOrigin());
		toast("success", "Referral link copied!");
	}
	if (fileLoading) {
		return <LoadingSpinner/>
	}
	if (!shareFile && !fileLoading) {
		return (
			<div className='bg-gray-50 dark:bg-gray-900 min-h-screen'>
				<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
					<h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Link Not Found</h1>
					<p className="mt-4 text-xl text-gray-600 dark:text-gray-300">
						This link may have expired or been removed.
					</p>
					<div className="mt-8">
						<Button onClick={() => navigate('/upload',{replace:true})}>Upload New Files</Button>
					</div>
				</div>
			</div>
		);
	}
    

	return (
		<div className="bg-gray-50 dark:bg-gray-900">
			<SEOManager
				title={seoSettings?.SharePageSeo?.title || "Share Your Files Securely"}
				description={
					seoSettings?.SharePageSeo?.description ||
					`Easily share files with secure, temporary links. With Openbeam you can upload and share files up to ${Setting?.maximumUploadSizeOffline}MB with end-to-end encryption.`
				}
				keywords={
					seoSettings?.SharePageSeo?.keywords ||
					"share file free, openbeam, secure file sharing, encrypted file transfer, temporary file link, private file sharing, free file upload, online file storage, fast file sharing, cloud file sharing, file download link, end-to-end encryption file transfer"
				}
				canonical={`${CLIENT_URL}/share/${id}`}
			/>

			{/* Expiration Time - Top & Bold */}
			<div className="w-full flex justify-center items-center py-4">
				<span className="text-xl font-bold text-primary-700 dark:text-primary-400 bg-primary-100 dark:bg-primary-900 rounded-lg px-6 py-2 shadow">
					<Clock className="h-5 w-5 inline-block mr-2 align-middle" />
					{expirationText}
				</span>
			</div>

			<div className="py-8 sm:py-12 max-w-full md:max-w-screen-xl mx-auto px-2 sm:px-4 md:px-6 lg:px-8">
				{/* Header */}
				<motion.header
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.5 }}
					className="text-center mb-12"
				>
					<h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
						Your Files Are Ready To Share
					</h1>
					<h3 className="mt-3 max-w-2xl mx-auto text-lg text-gray-600 dark:text-gray-300">
						Share this secure link with anyone you want to access these files.
					</h3>
				</motion.header>

				{/* Grid Layout */}
				<div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
					<ShareQRCode shareUrl={brandedLink || shareFile?.shareUrl} className="w-full" />
					<motion.div
						initial={{ opacity: 0, scale: 0.9 }}
						animate={{ opacity: 1, scale: 1 }}
						transition={{ duration: 0.5, delay: 0.1 }}
						className="w-full"
					>
						<Card className="w-full">
							<CardHeader>
								<CardTitle className="flex items-center">
									<Link2 className="h-5 w-5 mr-2 text-primary-600 dark:text-primary-400" />
									Share Link
								</CardTitle>
							</CardHeader>
							<CardContent>
								<div
									className={`space-y-4`}
								>
									<div
										className='flex flex-col justify-start items-start space-y-2'
									>
										<label className="text-sm font-medium text-gray-700 dark:text-gray-300">Original Link</label>
										<div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-4 break-all">
											<code className="text-sm text-gray-800 dark:text-gray-200 flex-grow overflow-hidden">
												{shareUrl}
											</code>
											<Button
												onClick={(e)=>handleCopy(shareUrl)}
												variant="ghost"
												className="ml-2 flex-shrink-0"
												aria-label="Copy link"
											>
												{copied ? (
													<Check className="h-5 w-5 text-success-500" />
												) : (
													<Copy className="h-5 w-5" />
												)}
											</Button>
											
										</div>
									</div>
									{
										brandedLink && (
											<div
												className='flex flex-col justify-start items-start space-y-2'
											>
												<label className="text-sm font-medium text-gray-700 dark:text-gray-300">
													Branded Link
													{
														shareFile?.brandingPreset?.logoUrl && (
															<img
																src={shareFile.brandingPreset.logoUrl}
																alt="Logo"
																className="inline-block h-5 w-5 ml-2 object-contain"
															/>
														)
													}
												</label>
												<div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-4 break-all">
													<code className="text-sm text-gray-800 dark:text-gray-200 flex-grow overflow-hidden">
														{brandedLink}
													</code>
													<Button
														onClick={()=>handleCopyBrandedLink(brandedLink)}
														variant="ghost"
														className="ml-2 flex-shrink-0"
														aria-label="Copy Branded link"
													>
														{copied ? (
															<Check className="h-5 w-5 text-success-500" />
														) : (
															<Copy className="h-5 w-5" />
														)}
													</Button>
												</div>
											</div>
										)
									}
								</div>

								<div className="mt-6 w-full">
									<h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
										Share via
									</h3>
									<div className="grid grid-cols-3 gap-3">
										<Button
											variant="outline"
											className="flex items-center justify-center w-full"
											onClick={() => {
												if(!isBrowser) return;
												window.open(
													`mailto:?subject=Files shared with you&body=I've shared some files with you. Access them here: ${shareUrl}`
												);
												dispatch(
													setShareFile({ id: shareFile?.fileId, userId: user?.id || "" })
												);
											}}
										>
											<Mail className="h-5 w-5 mr-2" />
											<span>Email</span>
										</Button>

										<Button
											variant="outline"
											className="flex items-center justify-center w-full"
											onClick={() => {
												if(!isBrowser) return;
												window.open(
													`https://wa.me/?text=I've shared some files with you. Access them here: ${shareUrl}`
												);
												dispatch(
													setShareFile({ id: shareFile?.fileId, userId: user?.id || "" })
												);
											}}
										>
											<Phone className="h-5 w-5 mr-2" />
											<span>WhatsApp</span>
										</Button>

										<Button
											variant="outline"
											className="flex items-center justify-center w-full"
											onClick={() => {
												if (navigator.share) {
													navigator.share({
														title: "Shared files",
														text: "I've shared some files with you",
														url: shareUrl,
													});
													dispatch(
														setShareFile({ id: shareFile?.fileId, userId: user?.id || "" })
													);
												}
											}}
										>
											<Share2 className="h-5 w-5 mr-2" />
											<span>More</span>
										</Button>
									</div>
								</div>


								<div className="mt-6">
									<h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
										File
									</h3>
									<ul className="divide-y divide-gray-200 dark:divide-gray-700">
										<li className="py-3 flex justify-between items-center">
											<div className="flex items-center">
												<span className="flex-shrink-0 h-10 w-10 rounded bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
													<File className="h-5 w-5 text-gray-600 dark:text-gray-400" />
												</span>
												<div className="ml-3 flex-1 overflow-hidden">
													<p className="text-sm font-medium text-gray-900 dark:text-white truncate">
														{shareFile?.filename || 'shared.zip'}
													</p>
													<p className="text-sm text-gray-500 dark:text-gray-400">
														{formatBytes(shareFile?.size || 0)}
													</p>
												</div>
											</div>
										</li>
									</ul>
								</div>


								{/* Lifecycle editor (only for owner) */}
								{user && shareFile.userId && (user._id === shareFile.userId._id || user._id === shareFile.userId) && (
									<div className="mt-8 border-t pt-6">
										<h3 className="text-lg font-medium text-gray-900 dark:text-gray-50 mb-3">Lifecycle Settings</h3>
										<div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs dark:text-gray-50 text-gray-500">
											<div className="flex items-center gap-2">
												<button
													type="button"
													onClick={() => setLifecycleEdit(v => ({ ...v, deleteAfterDownload: !v.deleteAfterDownload }))
													}
													className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${lifecycleEdit.deleteAfterDownload ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
													role="switch"
													aria-checked={lifecycleEdit.deleteAfterDownload}
												>
													<span className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition duration-200 ${lifecycleEdit.deleteAfterDownload ? 'translate-x-5' : 'translate-x-0'}`}></span>
												</button>
												<span>Delete After Download</span>
											</div>
											<div className="flex items-center gap-2">
												<button
													type="button"
													onClick={() => setLifecycleEdit(v => ({ ...v, deleteAfterFirstView: !v.deleteAfterFirstView }))
													}
													className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${lifecycleEdit.deleteAfterFirstView ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
													role="switch"
													aria-checked={lifecycleEdit.deleteAfterFirstView}
												>
													<span className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition duration-200 ${lifecycleEdit.deleteAfterFirstView ? 'translate-x-5' : 'translate-x-0'}`}></span>
												</button>
												<span>Delete After First View</span>
											</div>
											<div>
												<label className="block mb-1">Max Accesses</label>
												<input type="number" value={lifecycleEdit.maxAccesses} onChange={e=>setLifecycleEdit(v=>({...v,maxAccesses:e.target.value}))} className="w-full rounded border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-2 py-1" placeholder="e.g. 10" />
											</div>
											<div>
												<label className="block mb-1">Inactivity Days</label>
												<input type="number" value={lifecycleEdit.inactivityDays} onChange={e=>setLifecycleEdit(v=>({...v,inactivityDays:e.target.value}))} className="w-full rounded border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-2 py-1" placeholder="e.g. 7" />
											</div>
											<div className="flex items-center gap-2">
												<button
													type="button"
													onClick={() => setLifecycleEdit(v => ({ ...v, autoExtend: !v.autoExtend }))
													}
													className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${lifecycleEdit.autoExtend ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
													role="switch"
													aria-checked={lifecycleEdit.autoExtend}
												>
													<span className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition duration-200 ${lifecycleEdit.autoExtend ? 'translate-x-5' : 'translate-x-0'}`}></span>
												</button>
												<span>Auto Extend</span>
											</div>
										</div>
										<div className="mt-4 flex gap-2">
											<button onClick={submitLifecycle} className="px-3 py-1 text-xs rounded bg-primary-600 text-white hover:bg-primary-700">Save Lifecycle</button>
											<button onClick={()=>setLifecycleEdit({deleteAfterDownload:false,deleteAfterFirstView:false,maxAccesses:'',inactivityDays:'',autoExtend:false,autoExtendThreshold:5,autoExtendBy:'1d'})} className="px-3 py-1 text-xs rounded bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200">Reset</button>
										</div>
										<p className="mt-2 text-[10px] text-gray-500 dark:text-gray-400">Changing these may immediately delete the file if conditions are already met.</p>
									</div>
								)}

								{shareFile.note && (
									<div className="mt-6">
										<h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Message</h3>
										<div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4">
											<div className="mb-4" dangerouslySetInnerHTML={{ __html: formatHtmlWithImageResize(shareFile.note) }} />
										</div>
									</div>
								)}
							</CardContent>
							<CardFooter className="flex flex-col gap-4">
								<motion.div
									initial={{ scale: 0.9, opacity: 0 }}
									animate={{ scale: 1, opacity: 1 }}
									transition={{ duration: 0.6, type: "spring" }}
									className="w-full"
								>
									<Button
										disabled={expirationText === "Expired" || fileLoading || !shareFile}
										onClick={() => {
											if(!isBrowser) return;
											window.open(brandedLink || shareFile?.shareUrl, "_blank");
										}}
										className="relative w-full px-6 py-3 text-lg font-semibold text-white 
												bg-gradient-to-r from-primary-600 via-purple-600 to-pink-500 
												rounded-xl shadow-lg overflow-hidden 
												hover:scale-105 hover:shadow-2xl 
												transition-all duration-300 ease-out"
									>
										<motion.span
											initial={{ x: -10, opacity: 0 }}
											animate={{ x: 0, opacity: 1 }}
											transition={{ duration: 0.4, delay: 0.2 }}
											className="flex items-center justify-center"
										>
											<Download className="h-6 w-6 mr-2" />
											Download Now
										</motion.span>
										<motion.div
											className="absolute inset-0 rounded-xl bg-white/20"
											animate={{ opacity: [0, 0.4, 0] }}
											transition={{ duration: 2, repeat: Infinity }}
										/>
									</Button>
								</motion.div>
							</CardFooter>
						</Card>
					</motion.div>
					<div className="space-y-6 lg:sticky lg:top-4 h-fit w-full">
						<motion.div
							initial={{ opacity: 0, y: 30 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.6, delay: 0.3 }}
						>
							<Card className="w-full">
								<CardHeader>
									<CardTitle className="flex items-center gap-2">
										<Sparkles className="h-4 w-4 text-primary-500" />
										Branded Link
									</CardTitle>
								</CardHeader>
								<CardContent>
									{!user ? (
										<div className="bg-white dark:bg-gray-900 rounded-lg p-4 flex flex-col items-center justify-center text-center">
											<p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
												Register or Login to customize your branded share link and unlock more features.
											</p>
											<div className="flex gap-3">
												<Button
													variant="primary"
													size="md"
													onClick={() => open("signup")}
												>
													Register
												</Button>
												<Button
													variant="outline"
													size="md"
													onClick={() => open("login")}
												>
													Login
												</Button>
											</div>
										</div>
									) : (
										<>
											<BrandingCustomizer
												baseShareUrl={shareUrl}
												fileId={shareFile?.fileId}
												onGenerate={({ url }) => {
													setBrandedLink(url);
													setBrandCopied(false);
												}}
											/>
											{brandedLink && (
												<div className="mt-2 flex items-start gap-2">
													<div className="flex-1 bg-gray-100 dark:bg-gray-800 p-2 rounded text-xs break-all max-h-24 overflow-auto">
														{brandedLink}
													</div>
													<Button
														size="sm"
														variant="ghost"
														onClick={handleCopyBranded}
														aria-label="Copy branded link"
													>
														{brandCopied ? (
															<Check className="h-4 w-4 text-success-500" />
														) : (
															<Copy className="h-4 w-4" />
														)}
													</Button>
												</div>
											)}
											{!brandedLink && (
												<p className="mt-2 text-[10px] text-gray-500">
													Customize colors, upload logo/background, then generate to get a themed share link.
												</p>
											)}
										</>
									)}
								</CardContent>
							</Card>
						</motion.div>
						<motion.div
							initial={{ opacity: 0, y: 30 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.6, delay: 0.15 }}
						>
							<Card className="w-full">
								<CardHeader>
									<CardTitle className="flex items-center gap-2">
										<Sparkles className="h-5 w-5 text-primary-500" />
										Feedback
									</CardTitle>
								</CardHeader>
								<CardContent className="space-y-3">
									<p className="text-sm text-gray-600 dark:text-gray-400">
										Tell us what you think about this share. Your feedback helps improve the experience.
									</p>
									<Button
										variant="primary"
										className="w-full"
										onClick={openFeedback}
										disabled={!shareFile}
									>
										Give Feedback
									</Button>
								</CardContent>
							</Card>
						</motion.div>
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: 0.2 }}
                        >
                            <Card className="w-full">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Sparkles className="h-5 w-5 text-primary-500" />
                                        Invite & Earn
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                                        Share your referral link and invite friends to try{" "}
                                    <span className="font-semibold text-primary-600">OpenBeam</span>.  
                                        Unlock faster transfers and extra storage when they join 🚀
                                    </p>

                                    {/* Referral Link */}
                                    <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-800 rounded-lg px-3 py-2 border border-gray-200 dark:border-gray-700">
                                        <span className="truncate text-xs text-gray-700 dark:text-gray-300">
                                            {getOrigin()}
                                        </span>
                                        <Button
                                            size="sm"
                                            variant="secondary"
                                            onClick={handleCopyLink}
                                        >
                                            Copy
                                        </Button>
                                    </div>

                                    {/* Share Buttons */}
                                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        <Button
                                            variant="outline"
                                            className="flex items-center justify-center gap-2"
                                            onClick={() =>{
												if(!isBrowser) return;
                                                window.open(
                                                    `mailto:?subject=Try OpenBeam&body=Check out OpenBeam: ${window.location.origin}`
                                                )
											}}
                                        >
                                            <Mail className="h-4 w-4" /> Email
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="flex items-center justify-center gap-2"
                                            onClick={() =>{
												if(!isBrowser) return;
												window.open(
                                                    `https://wa.me/?text=Try OpenBeam for free file sharing: ${getOrigin()}`
                                                )
											}}
                                        >
                                            <Phone className="h-4 w-4" /> WhatsApp
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="flex items-center justify-center gap-2"
                                            onClick={() =>
                                                navigator.share &&
                                                navigator.share({
                                                    title: "OpenBeam Referral",
                                                    text: "Check out OpenBeam for fast, free file sharing",
                                                    url: getOrigin(),
                                                })
                                            }
                                        >
                                            <Share2 className="h-4 w-4" /> More
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
						
					</div>
				</div>

				<div className="mt-8 sm:mt-12 text-center w-full">
					<Button
						variant="primary"
						size="lg"
						onClick={() => navigate("/upload", { replace: true })}
					>
						Upload More Files
					</Button>
				</div>
			</div>

			{/* Feedback popup */}
			{showFeedback && (
				<UploadFeedbackPopup
					open={showFeedback}
					onClose={closeFeedback}
					attempt={attemptForFeedback}
				/>
			)}
        </div>
	);

};