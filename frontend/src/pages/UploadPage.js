import { Upload, X,ChevronUp, Lock, Clock, Shield, Trash } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastingContext';
import { useSettings } from '../contexts/SettingContext';
import { useUploading } from '../contexts/UploadingContext';
import { generateRandomPassword } from '../utils/fileUtils';
import { CLIENT_URL, generateId, getExpiresTime } from '../config';
import FileDropZone from '../components/layouts/FileDropZone';
import SelectedFilesList from '../components/layouts/SelectedFilesList';
import NotesForm from '../components/layouts/NotesForm';
import TagInputForm from '../components/layouts/TagInputForm';
import UploadButtonWithProgress from '../components/layouts/UploadButtonWithProgress';
import logger from '../utils/logger.utils';

// React & libs
import { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import AdvanceSettings from '../components/layouts/AdvanceSettings';
import FlappyBirdGame from '../components/gams/FlappyBirdGame';
import RecentUploadsWithActions from '../components/layouts/RecentUploadsWithActions';
import { useDispatch } from 'react-redux';
import { deleteBulk, deleteUploads, deleteUploadUnique, deleteUploadUniqueBulk, fetchRecentUploads, setShareFile } from '../store-slice/upload-slice';
import { Button } from '../components/ui/Button';
import SEOManager from '../hooks/SEOManager';



export const UploadPage = () => {
    const { uploadFile, uploading, progresses, RecentUploads, fetchRecentFiles } = useUploading();
    const { Setting } = useSettings();
    const { user } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();

    // Local state
    const [files, setFiles] = useState([]);
    const [disabledFiles, setDisabledFiles] = useState([]); // Track disabled files during upload
    const [shareIds, setShareIds] = useState({}); // map original temp file id -> generated share id
    const [note, setNote] = useState('');
    const [sendingEmails, setSendingEmails] = useState([]);
    const [isExpanded, setIsExpanded] = useState(true);
    const [expiration, setExpiration] = useState('60m');
    const [maxUploadingSize, setMaxUploadingSize] = useState(7);
    const [isLocked, setIsLocked] = useState(false);
    const [unlockTime, setUnlockTime] = useState('');
    const [isEncrypted, setIsEncrypted] = useState(false);
    const [password, setPassword] = useState('');
    const [showAdvanced, setShowAdvanced] = useState(false);
    // Smart Expiry & Ephemeral
    const [deleteAfterDownload, setDeleteAfterDownload] = useState(false);
    const [deleteAfterFirstView, setDeleteAfterFirstView] = useState(false);
    const [maxAccesses, setMaxAccesses] = useState('');
    const [inactivityDays, setInactivityDays] = useState('');
    const [requiredAccess, setRequiredAccess] = useState(false);
    const [autoExtend, setAutoExtend] = useState(false);
    const [autoExtendThreshold, setAutoExtendThreshold] = useState(5);
    const [autoExtendBy, setAutoExtendBy] = useState('1d');

    // Dropzone
    const onDrop = useCallback((acceptedFiles) => {
        const newFiles = acceptedFiles.map(f => Object.assign(f, { id: generateId() }));
        setFiles(prev => [...prev, ...newFiles]);
    }, []);
    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, maxSize: maxUploadingSize * 1024 * 1024 * 1024 });

    // Adjust max upload size when settings or user change
    useEffect(() => {
        setMaxUploadingSize(user ? (Setting?.maximumUploadSizeRegistered ?? 1) : (Setting?.maximumUploadSizeOffline ?? 1));
    }, [Setting, user]);

    // Disable files that are currently uploading
    const isFileUploading = useCallback((id) => {
        return uploading && progresses && progresses[id] && progresses[id].status === 'uploading';
    }, [uploading, progresses]);

    // Remove file handler (with upload disable check)
    const removeFile = useCallback((id) => {
        // If file is uploading, disable removal
        if (isFileUploading(id)) {
            setDisabledFiles(prev => [...prev, id]);
            return;
        }
        setFiles(f => f.filter(x => x.id !== id));
    }, [isFileUploading]);

    // Cross button handler for removing file (always allow)
    const handleCrossRemove = useCallback((id) => {
        setFiles(f => f.filter(x => x.id !== id));
        setDisabledFiles(prev => prev.filter(fid => fid !== id));
    }, []);

    const toggleEncryption = useCallback(() => {
        if(!user){
            return;
        }
        setIsEncrypted(prev => {
            if (!prev && !password) setPassword(generateRandomPassword());
            return !prev;
        });
    }, [user, password]);

    const handleSubmit = useCallback(async (guestEmail) => {
        // e.preventDefault();
        if (!files.length) return;

        // Validate unlock time
        if (isLocked && unlockTime) {
            const unlockDate = new Date(unlockTime);
            const expiresAt = getExpiresTime(expiration);
            if (expiresAt.getTime() <= unlockDate.getTime()) {
                toast('error', 'Expiration time must be later than the unlock time.');
                return;
            }
        }

        // Emails
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!sendingEmails.every(e => emailRegex.test(e))) {
            toast('error', 'Invalid email addresses');
            return;
        }

        try {
            if (files.length === 1) {
                const tempId = files[0].id;
                const id = generateId();
                // map early so progress updates reference correct share id
                setShareIds(prev => ({ ...prev, [tempId]: id }));
                const shareDetails = {
                    id,
                    uploadedBy: user ? user.email : guestEmail,
                    file: files[0],
                    sendingEmail: sendingEmails.length ? sendingEmails : [],
                    note: note.trim(),
                    type: files[0].type,
                    createdAt: Date.now(),
                    expiresAt: expiration,
                    downloadCount: 0,
                    encrypted: user ? isEncrypted : false,
                    password: user ? (isEncrypted ? password : '') : '',
                    isLocked,
                    unlockTime: user ? (isLocked ? unlockTime : null) : null,
                    deleteAfterDownload: user ? deleteAfterDownload : false,
                    deleteAfterFirstView: user ? deleteAfterFirstView : false,
                    maxAccesses: user ? (maxAccesses ? parseInt(maxAccesses,10) : null) : null,
                    inactivityDays: user ? (inactivityDays ? parseInt(inactivityDays,10) : null) : null,
                    autoExtend: user ? autoExtend : false,
                    autoExtendThreshold: user ? (autoExtend ? parseInt(autoExtendThreshold,10) : null) : null,
                    autoExtendBy: user ? (autoExtend ? autoExtendBy : null) : null,
					requiredAccess: user ? requiredAccess : false
                };
                
                const { fileUrl } = await uploadFile(shareDetails) || {};
                if (fileUrl) {
                    setShareIds(prev => ({ ...prev, [tempId]: id }));
                    navigate(`/share/${id}`);
                }
                return;
            }
            const uploadedIds = [];
            for (let i = 0; i < files.length; i++) {
                const f = files[i];
                const tempId = f.id;
                const id = generateId();
                // map early for progress tracking
                setShareIds(prev => ({ ...prev, [tempId]: id }));
                    toast('info', `Uploading ${f.name} (${i + 1}/${files.length})`);
                    const shareDetails = {
                        id,
                        file: f,
                        uploadedBy: user ? user.email : guestEmail,
                        sendingEmail: sendingEmails.length ? sendingEmails : [],
                        note: note.trim(),
                        type: f.type,
                        createdAt: Date.now(),
                        expiresAt: expiration,
                        downloadCount: 0,
                        encrypted: user ? isEncrypted : false,
                        password: user ? (isEncrypted ? password : '') : '',
                        isLocked,
                        unlockTime: user ? (isLocked ? unlockTime : null) : null,
                        deleteAfterDownload: user ? deleteAfterDownload : false,
                        deleteAfterFirstView: user ? deleteAfterFirstView : false,
                        maxAccesses: user ? (maxAccesses ? parseInt(maxAccesses,10) : null) : null,
                        inactivityDays: user ? (inactivityDays ? parseInt(inactivityDays,10) : null) : null,
                        autoExtend: user ? autoExtend : false,
                        autoExtendThreshold: user ? (autoExtend ? parseInt(autoExtendThreshold,10) : null) : null,
                        autoExtendBy: user ? (autoExtend ? autoExtendBy : null) : null,
						requiredAccess: user ? requiredAccess : false
                    };
                    
                    const { fileUrl } = await uploadFile(shareDetails) || {};
                    if (fileUrl) {
                        uploadedIds.push(id);
                        setShareIds(prev => ({ ...prev, [tempId]: id }));
                    } else break;
                }
            if (uploadedIds.length) {
                toast('success', `Uploaded ${uploadedIds.length} file${uploadedIds.length > 1 ? 's' : ''}`);
                // navigate(`/share/${uploadedIds[0]}`);
            }
        } catch (err) {
            logger.error('Sequential upload failed', err);
            toast('error', err.message || 'Upload failed');
        }
    }, [
        files,
        sendingEmails,
        note,
        isEncrypted,
        password,
        isLocked,
        unlockTime,
        expiration,
        uploadFile,
        toast,
        navigate,
        deleteAfterDownload,
        deleteAfterFirstView,
        maxAccesses,
        inactivityDays,
        autoExtend,
        autoExtendThreshold,
        autoExtendBy,
		requiredAccess
    ]);

    useEffect(()=>{
        if(user){
            setShowAdvanced(false);
            fetchRecentFiles();
        }
    },[user])


    return (
        <div className='bg-gray-50 dark:bg-gray-900'>
            <SEOManager
                title="Upload Files – Secure & Encrypted Sharing | Openbeam"
                description="Upload files securely with Openbeam. Enjoy fast, encrypted, and reliable file transfers with full control over privacy and sharing options."
                keywords="upload files, secure file upload, encrypted file transfer, fast file sharing, private file uploads, Openbeam"
                canonical={`${CLIENT_URL}/upload`}
            />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-12">
                    <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
                        Upload & Share Files
                    </h1>
                    <p className="mt-3 max-w-2xl mx-auto text-xl text-gray-600 dark:text-gray-300">
                        Securely share files with anyone, anywhere.
                    </p>
                </div>
                <div className='py-12 flex flex-col md:flex-row'>
                    <div className="mx-auto max-w-3xl">
                        <Card>
                            <CardHeader>
                                <CardTitle>Select Files</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div>
                                    <FileDropZone
                                        getRootProps={getRootProps}
                                        getInputProps={getInputProps}
                                        isDragActive={isDragActive}
                                        user={user}
                                        Setting={Setting}
                                    />
                                    {files.length > 0 && (
                                        <SelectedFilesList
                                            files={files}
                                            isExpanded={isExpanded}
                                            toggleExpand={() => setIsExpanded(!isExpanded)}
                                            removeFile={removeFile}
                                            clearAllFiles={() => setFiles([])}
                                            shareIds={shareIds}
                                            disabledFiles={disabledFiles}
                                            onCrossRemove={handleCrossRemove}
                                        />
                                    )}

                                    <div className="mt-6 space-y-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                Add a Message (Optional)
                                            </label>
                                            <NotesForm onChangeNotes={(value) => setNote(value)} />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                Add Recipient Email (Optional)
                                            </label>
                                            <TagInputForm
                                                isEditing
                                                placeholder='Add the recipient email...'
                                                className="w-full rounded-md border-gray-300 p-2 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500"
                                                onChange={(value) => setSendingEmails(value)}
                                            />
                                        </div>

                                        <div className="mt-6 space-y-4">
                                            <div>
                                                <label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                    <Clock className="h-4 w-4 mr-1" />
                                                    Set Expiration
                                                </label>
                                                <select
                                                    value={expiration}
                                                    onChange={(e) => setExpiration(e.target.value)}
                                                    className="w-full border-dashed border-2 rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500 dark:bg-gray-800 dark:text-white"
                                                >
                                                    {Setting && Setting.fileExpiresTime && Setting.fileExpiresTime.map((expire, index) => {
                                                        let locked = false;
                                                        if (expire?.requiredLogin) {
                                                            locked = !user;
                                                        }
                                                        return (
                                                            <option disabled={locked} key={index} value={expire.value}>{expire.label} {locked && '🔒(Locked for Guest)'}</option>
                                                        );
                                                    })}
                                                </select>
                                            </div>
                                            <AdvanceSettings
                                                unlockTime ={unlockTime}
                                                setUnlockTime ={	setUnlockTime}
                                                isLocked ={	isLocked}
                                                setIsLocked ={	setIsLocked}
                                                isEncrypted ={	isEncrypted}
                                                toggleEncryption ={	toggleEncryption}
                                                password ={	password}
                                                setPassword ={	setPassword}
                                                deleteAfterDownload ={	deleteAfterDownload}
                                                setDeleteAfterDownload ={	setDeleteAfterDownload}
                                                deleteAfterFirstView ={	deleteAfterFirstView}
                                                setDeleteAfterFirstView ={	setDeleteAfterFirstView}
                                                maxAccesses ={	maxAccesses}
                                                setMaxAccesses ={	setMaxAccesses}
                                                autoExtend ={	autoExtend}
                                                setAutoExtend ={	setAutoExtend}
                                                autoExtendThreshold ={	autoExtendThreshold}
                                                setAutoExtendThreshold ={	setAutoExtendThreshold}
                                                autoExtendBy ={	autoExtendBy}
                                                setAutoExtendBy ={	setAutoExtendBy}
                                                inactivityDays={inactivityDays}
                                                setInactivityDays={setInactivityDays}
												requiredAccess={requiredAccess}
												setRequiredAccess={setRequiredAccess}
                                                handleSubmit={handleSubmit}
                                                uploading={uploading}
                                                files={files}
                                                progresses={progresses}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                    <RecentUploadsCard
                        RecentUploads={RecentUploads}
                    />
                </div>
            </div>
        </div>
    );
};

const RecentUploadsCard = ({RecentUploads}) => {
	const dispatch = useDispatch();
	const {user} = useAuth();
	const {toast} = useToast();
	const [selectedFiles,setSelectedFiles] = useState([]);
	const HandleDeletFiles = useCallback(async () => {
		if(selectedFiles.length === 0) return;
		if(user){
			if(selectedFiles.length > 1){
				dispatch(deleteBulk(selectedFiles))
			}else{
				dispatch(deleteUploads(selectedFiles[0]))
			}
		}else{
			if(selectedFiles.length > 1){
				dispatch(deleteUploadUniqueBulk(selectedFiles))
			}else{
				dispatch(deleteUploadUnique(selectedFiles[0]))
			}
		}
		setSelectedFiles([])
	}, [dispatch,selectedFiles]);
	
	const handleSelectFile = (id)=>{
		if(selectedFiles.includes(id)){
			setSelectedFiles(selectedFiles.filter(fileId => fileId !== id));
		}else{
			setSelectedFiles([...selectedFiles, id]);
		}
		
	}

	const handleCopy = useCallback((fileId) => {
		const shareUrl = `${CLIENT_URL}/share/${fileId}`;
		dispatch(setShareFile(fileId));
		window.open(shareUrl, '_blank');
	}, [dispatch, toast]);

	return (
		<Card className="shadow-md rounded-2xl mt-12 border min-w-full md:min-w-[400px] border-gray-200 dark:border-gray-700">
			<SEOManager
				title={"Recent Uploads"}
				description={"View and manage your recent uploads."}
				keywords={"uploads, file management, openbeam, recent files, cloud storage, file sharing, share upto 100GB, unique id"}
				canonical={`${CLIENT_URL}/uploads`}
			/>
			<CardHeader className="pb-2 flex flex-row">
				<CardTitle>Recent Uploads ({RecentUploads?.length || 0})</CardTitle>
				<Button
					variant="danger"
					size="sm"
					className={`ml-2 rounded-lg ${selectedFiles.length <= 0 ? 'opacity-0 cursor-not-allowed' : ''}`}
					onClick={HandleDeletFiles}
				>
					<Trash color='red' className="h-4 w-4 mr-1" />
					<span>Delete Selected</span>
				</Button>
			</CardHeader>
			<CardContent>
				{RecentUploads?.length > 0 ? (
					<div className='space-y-4'>
						{RecentUploads.map((activity, index) => (
							<RecentUploadsWithActions 
								key={activity._id || index} 
								file={activity}
								index={index} 
								selectedFiles={selectedFiles}
								onCopy={handleCopy}
								onSelect={handleSelectFile}
							/>
						))}

					</div>
				):(
					<div className="py-8 text-center text-gray-500 dark:text-gray-400">
                        No Recent Uploads found.
					</div>
				)} 
			</CardContent>
		</Card>
	);
}