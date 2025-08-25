import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { Link2, Copy, Check, Share2, Mail, Phone, Download, Clock, File, Sparkles } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../components/ui/Card';
import { formatBytes } from '../utils/fileUtils';
import { useDispatch, useSelector } from 'react-redux';
import { clearError, clearMessage, fetchShareFile, setShareFile, updateLifecycle } from '../store-slice/upload-slice';
import { BrandingCustomizer } from '../components/BrandingCustomizer';
import { useToast } from '../contexts/ToastingContext';
import { useAuth } from '../contexts/AuthContext';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import logger from '../utils/logger.utils';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL } from '../config';
import { useSettings } from '../contexts/SettingContext';

export const SharePage = () => {
	const { id } = useParams();
	const {user} = useAuth();
	const navigate = useNavigate();
	const location = useLocation();
    const [copied, setCopied] = useState(false);
	const{Setting} = useSettings();
    // Lifecycle edit local state (owner only)
    const [lifecycleEdit, setLifecycleEdit] = useState({
        deleteAfterDownload: false,
        deleteAfterFirstView: false,
        maxAccesses: '',
        inactivityDays: '',
        autoExtend: false,
        autoExtendThreshold: 5,
        autoExtendBy: '1d'
    });
    
    const [expirationText, setExpirationText] = useState('');
    const [brandedLink, setBrandedLink] = useState('');
    const [brandCopied, setBrandCopied] = useState(false);
	const {shareFile,isLoading:fileLoading,error,message } = useSelector(state => state.uploads);

	const dispatch = useDispatch();
	const{toast} = useToast();
	const[shareUrl,setShareUrl] = useState(`${window.location.origin}/d/${id}`);
	useEffect(() => {
		if (!shareFile?.expiresAt) return;

		const updateCountdown = () => {
			const now = new Date();
			const expiry = new Date(shareFile.expiresAt);
			const diffMs = expiry - now;

			if (diffMs <= 0) {
				setExpirationText("Expired");
                // navigate('/upload')
                dispatch(fetchShareFile(id));
				return;
			}

			const totalSeconds = Math.floor(diffMs / 1000);
			const days = Math.floor(totalSeconds / (60 * 60 * 24));
			const hours = Math.floor((totalSeconds % (60 * 60 * 24)) / (60 * 60));
			const minutes = Math.floor((totalSeconds % (60 * 60)) / 60);
			const seconds = totalSeconds % 60;

			let text = "Expires in ";
			if (days > 0) text += `${days} day${days > 1 ? 's' : ''} `;
			if (hours > 0 || days > 0) text += `${hours} hour${hours !== 1 ? 's' : ''} `;
			if (minutes > 0 || hours > 0 || days > 0) text += `${minutes} minute${minutes !== 1 ? 's' : ''} `;
			text += `${seconds} second${seconds !== 1 ? 's' : ''}`;

			setExpirationText(text.trim());
		};

		updateCountdown(); // Run immediately on mount
		const interval = setInterval(updateCountdown, 1000);

		return () => clearInterval(interval);
	}, [shareFile?.expiresAt]);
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
        }
    },[shareFile]);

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
            toast('success','Lifecycle updated');
            dispatch(fetchShareFile(shareFile.fileId));
        }catch(e){
            toast('error', e?.message || 'Update failed');
        }
    };
    useEffect(() => {
        if (!id && fileLoading) return;

        // If fetch is complete and shareFile is still null
        if (shareFile === null || shareFile === undefined) {
            const timer = setTimeout(() => {
            	toast("error", "Share file not found or expired");
                navigate('/upload');
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [id,fileLoading, shareFile]);

	
	const fetchShareData = async () => {
		if (!id) {
			navigate('/upload');
			return;
		}
		// Calculate expiration text
		const now = new Date();
		const expiry = new Date(shareFile.expiresAt);
		const diffTime = Math.abs(expiry.getTime() - now.getTime());
		const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
		
		if (diffDays > 1) {
			setExpirationText(`Expires in ${diffDays} days`);
		} else {
			const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
			if (diffHours > 1) {
				setExpirationText(`Expires in ${diffHours} hours`);
			} else {
				const diffMinutes = Math.ceil(diffTime / (1000 * 60));
				setExpirationText(`Expires in ${diffMinutes} minutes`);
			}
		}
	}
	useEffect(() => {
        if(shareFile){
            fetchShareData();
        }
	}, [shareFile]);
	useEffect(()=>{
		if(id){
			dispatch(fetchShareFile(id));
		}
	},[id])
    useEffect(()=>{
        if(error){
            toast("error",error);
            const timer = setTimeout(() => {
                dispatch(clearError());
            }, 3000);
            return ()=> clearTimeout(timer); 
        }
    },[error])
    useEffect(()=>{
        if(message){
            toast("info",message);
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
			toast('success',"Link Copied!");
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

    

    const handleCopyBranded = async () => {
        if(!brandedLink) return;
        try {
            setBrandCopied(true);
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
		<div className='bg-gray-50 dark:bg-gray-900'>
			<SEOManager
				title={"Share Your Files Securely"}
				description={
					shareFile?.note ||
					`Easily share files with secure, temporary links. With Openbeam you can upload and share files up to ${Setting?.maximumUploadSizeOffline}MB with end-to-end encryption.`
				}
				keywords={
					"share file free, openbeam, secure file sharing, encrypted file transfer, temporary file link, private file sharing, free file upload, online file storage, fast file sharing, cloud file sharing, file download link, end-to-end encryption file transfer"
				}
				canonical={`${CLIENT_URL}/share/${id}`}
			/>

			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.5 }}
					className="text-center mb-12"
				>
					<h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
					    Your Files Are Ready To Share
					</h1>
					<p className="mt-3 max-w-2xl mx-auto text-xl text-gray-600 dark:text-gray-300">
					    Share this secure link with anyone you want to access these files.
					</p>
				</motion.div>

				<div className="w-full">
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
						<motion.div 
							initial={{ opacity: 0, y: 30 }} 
							animate={{ opacity: 1, y: 0 }} 
							transition={{ duration: 0.6, delay: 0.3 }}
							className="text-center lg:top-0 lg:sticky md:self-start w-full"
						>
							<div className="relative inline-block w-full">
								<div className="absolute inset-0 bg-gradient-to-r from-primary-500 via-purple-500 to-pink-500 rounded-2xl blur opacity-30 animate-pulse"></div>

								<div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
									<div className="flex items-center justify-center gap-2 mb-3">
										<Sparkles className="h-5 w-5 text-primary-500" />
										<h3 className="text-lg font-bold text-gray-900 dark:text-white">
											Invite & Earn
										</h3>
									</div>
									<p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
										Share your referral link and invite friends to try <span className="font-semibold text-primary-600">OpenBeam</span>.  
										Unlock faster transfers and extra storage when they join 🚀
									</p>

									{/* Referral Link Box */}
									<div className="flex items-center justify-between bg-gray-50 dark:bg-gray-900 rounded-lg px-3 py-2 border border-gray-200 dark:border-gray-700">
										<span className="truncate text-xs text-gray-700 dark:text-gray-300">
											{window.location.origin}
										</span>
										<Button
											size="sm"
											variant="secondary"
											className="bg-gradient-to-r from-primary-600 to-purple-600 text-white rounded-lg hover:scale-105 transition"
											onClick={async () => {
												await navigator.clipboard.writeText(window.location.origin);
												toast('success', 'Referral link copied!');
											}}
										>
											Copy
										</Button>
									</div>

									{/* Share Buttons */}
									<div className="mt-4 grid grid-cols-3 gap-3">
										<Button
											variant="outline"
											className={"w-min"}
											onClick={() => window.open(`mailto:?subject=Try OpenBeam&body=Check out OpenBeam: ${window.location.origin}`)}
										>
											<Mail className="h-4 w-4 mr-2" /> Email
										</Button>
										<Button
											variant="outline"
											onClick={() => window.open(`https://wa.me/?text=Try OpenBeam for free file sharing: ${window.location.origin}`)}
										>
											<Phone className="h-4 w-4 mr-2" /> WhatsApp
										</Button>
										<Button
											variant="outline"
											onClick={() => {
												if (navigator.share) {
													navigator.share({
														title: 'OpenBeam Referral',
														text: 'Check out OpenBeam for fast, free file sharing',
														url: window.location.origin,
													});
												}
											}}
										>
											<Share2 className="h-4 w-4 mr-2" /> More
										</Button>
									</div>
								</div>
							</div>
						</motion.div>
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                            className="md:col-span-2 w-full"
                        >
                            <Card className="w-full">
                                <CardHeader>
                                    <CardTitle className="flex items-center">
                                        <Link2 className="h-5 w-5 mr-2 text-primary-600 dark:text-primary-400" />
                                        Share Link
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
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

                                    <div className="mt-6">
                                        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                                            Share via
                                        </h3>
                                        <div className="grid grid-cols-3 gap-3">
                                            <Button
                                                variant="outline"
                                                fullWidth
                                                onClick={() => (window.open(`mailto:?subject=Files shared with you&body=I've shared some files with you. Access them here: ${shareUrl}`),dispatch(setShareFile({id:shareFile?.fileId,userId:user?.id || ''})))}
                                            >
                                                <Mail className="h-5 w-5 mr-2" />
                                                Email
                                            </Button>
                                            <Button
                                                variant="outline"
                                                fullWidth
                                                onClick={() => (window.open(`https://wa.me/?text=I've shared some files with you. Access them here: ${shareUrl}`),dispatch(setShareFile({id:shareFile?.fileId,userId:user?.id || ''})))}
                                            >
                                                <Phone className="h-5 w-5 mr-2" />
                                                WhatsApp
                                            </Button>
                                            <Button
                                                variant="outline"
                                                fullWidth
                                                onClick={() => {
                                                    if (navigator.share) {
                                                        navigator.share({
                                                            title: 'Shared files',
                                                            text: 'I\'ve shared some files with you',
                                                            url: shareUrl,
                                                        });
                                                    }
                                                }}
                                            >
                                                <Share2 className="h-5 w-5 mr-2" />
                                                More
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
                                            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">Lifecycle Settings</h3>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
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

                                    <div className="mt-6">
                                        <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                                            <Clock className="h-4 w-4 mr-1" />
                                            {expirationText}
                                        </div>
                                        {shareFile.encrypted && (
                                            <div className="flex items-center mt-2 text-sm text-gray-600 dark:text-gray-400">
                                                <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                                </svg>
                                                Protected with password
                                            </div>
                                        )}
                                    </div>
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
											onClick={() => window.open(brandedLink || shareFile?.shareUrl, "_blank")}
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
												View Download Page
											</motion.span>

											{/* Glow / Pulse Animation Layer */}
											<motion.div
												className="absolute inset-0 rounded-xl bg-white/20"
												animate={{ opacity: [0, 0.4, 0] }}
												transition={{ duration: 2, repeat: Infinity }}
											/>
										</Button>
									</motion.div>

                                    <div className="w-full">
                                        <div className="flex items-center mb-2 text-sm font-medium text-gray-900 dark:text-white">
                                            <Sparkles className="h-4 w-4 mr-1 text-primary-500" />
                                            Branded Link
                                        </div>
                                        {!user ? (
                                            <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-4 flex flex-col items-center justify-center">
                                                <p className="text-sm text-gray-700 dark:text-gray-300 mb-4 text-center">Register or Login to customize your branded share link and unlock more features.</p>
                                                <div className="flex gap-3">
                                                    <Button
                                                        variant="primary"
                                                        size="md"
                                                        className="px-6 py-2 rounded-full shadow"
                                                        onClick={() => navigate('/signup',{state:location})}
                                                    >
                                                        Register
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="md"
                                                        className="border-primary-600 text-primary-600 px-6 py-2 rounded-full shadow"
                                                        onClick={() => navigate('/login',{state:location})}
                                                    >
                                                        Login
                                                    </Button>
                                                </div>
                                            </div>
                                        ) : (
                                            <>
                                                <BrandingCustomizer baseShareUrl={shareUrl} fileId={shareFile?.fileId} onGenerate={({url})=>{setBrandedLink(url); setBrandCopied(false);}} />
                                                {brandedLink && (
                                                    <div className="mt-2 flex items-start gap-2">
                                                        <div className="flex-1 bg-gray-100 dark:bg-gray-800 p-2 rounded text-xs break-all max-h-24 overflow-auto">{brandedLink}</div>
                                                        <Button size="sm" variant="ghost" onClick={handleCopyBranded} aria-label="Copy branded link">
                                                            {brandCopied ? <Check className="h-4 w-4 text-success-500" /> : <Copy className="h-4 w-4" />}
                                                        </Button>
                                                    </div>
                                                )}
                                                {!brandedLink && <p className="mt-2 text-[10px] text-gray-500">Customize colors, upload logo/background, then generate to get a themed share link.</p>}
                                            </>
                                        )}
                                    </div>
                                </CardFooter>
                            </Card>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.5, delay: 0.2 }}
                            className="lg:top-0 lg:sticky lg:self-start w-full"
                        >
                            <Card className="w-full">
								<CardHeader>
									<CardTitle>QR Code to Start Download</CardTitle>
								</CardHeader>
								<CardContent className="flex flex-col items-center">
									<div className="bg-white p-4 rounded-lg">
										<QRCodeSVG value={shareUrl} size={200} />
									</div>
									<p className="mt-4 text-sm text-gray-600 dark:text-gray-400 text-center">
										Scan with a mobile device to download files
									</p>
								</CardContent>
                            </Card>
                        </motion.div>
                    </div>

                    <div className="mt-8 text-center">
						<Button
							variant="primary"
							size="lg"
							onClick={() => navigate('/upload',{replace:true})}
						>
							Upload More Files
						</Button>
					</div>					
				</div>
			</div>
		</div>

	);
};