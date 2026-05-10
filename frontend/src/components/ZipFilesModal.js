import React, { lazy, useCallback, useState } from 'react';
import Modal from './ui/Modal';
import { Button } from './ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { Clock, Upload } from 'lucide-react';
import { useSettings } from '../contexts/SettingContext';
import { generateRandomPassword } from '../utils/fileUtils';
const AdvanceSettings = lazy(()=> import('./layouts/AdvanceSettings'));
const TagInputForm = lazy(()=> import('./layouts/TagInputForm'));
const NotesForm = lazy(()=> import('./layouts/NotesForm'));

const ZipFilesModal = ({ open, onClose, onSubmit ,isLoading}) => {
	const { Setting } = useSettings();
	const { user } = useAuth();
    const [note, setNote] = useState('');
	const [zipFileName, setZipFileName] = useState('');
	const [isHuman, setIsHuman] = useState(false);
	
	const [sendingEmails, setSendingEmails] = useState([]);
	const [expiration, setExpiration] = useState('60m');
	const [isLocked, setIsLocked] = useState(false);
	const [unlockTime, setUnlockTime] = useState('');
	const [isEncrypted, setIsEncrypted] = useState(false);
	const [password, setPassword] = useState('');
	// Smart Expiry & Ephemeral
	const [deleteAfterDownload, setDeleteAfterDownload] = useState(false);
	const [maxAccesses, setMaxAccesses] = useState('');
	const [inactivityDays, setInactivityDays] = useState('');
	const [autoExtend, setAutoExtend] = useState(false);
	const [autoExtendThreshold, setAutoExtendThreshold] = useState(5);
	const [autoExtendBy, setAutoExtendBy] = useState('1d');
	const [requiredAccess, setRequiredAccess] = useState(false);
    const handleSubmit = () => {
		onSubmit?.({
			userId: user._id,
			mergeFileName: zipFileName?.trim() || undefined,
			note,
			sendingEmails,
			expiration,
			isLocked,
			unlockTime,
			isEncrypted,
			password,
			deleteAfterDownload,
			maxAccesses,
			inactivityDays,
			autoExtend,
			autoExtendThreshold,
			autoExtendBy,
			requiredAccess
		})
    };
	const toggleEncryption = useCallback(() => {
		setIsEncrypted((prev) => {
			if (!prev && !password) {
				setPassword(generateRandomPassword());
			}
			return !prev;
		});
	}, [password]);
    return (
        <Modal open={open} onClose={onClose} title="Zip Selected Files">
            <div className="mt-6 space-y-4">
				<div className="mt-4">
					<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
						ZIP file name (optional)
					</label>
					<input
						type="text"
						value={zipFileName}
						onChange={(e) => setZipFileName(e.target.value)}
						placeholder="e.g., project-assets.zip"
						className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white"
					/>
					<p className="mt-1 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
						Leave blank to use a default name. Avoid special characters.
					</p>
				</div>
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
						uploadType = "none"
						unlockTime ={unlockTime}
						setUnlockTime ={setUnlockTime}
						isLocked ={isLocked}
						setIsLocked ={setIsLocked}
						isEncrypted ={isEncrypted}
						toggleEncryption ={toggleEncryption}
						password ={password}
						setPassword ={setPassword}
						deleteAfterDownload ={deleteAfterDownload}
						setDeleteAfterDownload ={setDeleteAfterDownload}
						maxAccesses ={maxAccesses}
						setMaxAccesses ={setMaxAccesses}
						autoExtend ={autoExtend}
						setAutoExtend ={setAutoExtend}
						autoExtendThreshold ={autoExtendThreshold}
						setAutoExtendThreshold ={setAutoExtendThreshold}
						autoExtendBy ={autoExtendBy}
						setAutoExtendBy ={setAutoExtendBy}
						inactivityDays={inactivityDays}
						requiredAccess={requiredAccess}
						handleHumanVerify={(value)=> setIsHuman(value)}
						setRequiredAccess={setRequiredAccess}
						setInactivityDays={setInactivityDays}
					/>
					<Button
						onClick={handleSubmit}
						fullWidth
						size="lg"
						isLoading={isLoading}
						disabled={isLoading || !isHuman}
						leftIcon={<Upload className="h-5 w-5" />}
					>
						Merge the files
					</Button>
				</div>
			</div>
        </Modal>
    );
};
export default ZipFilesModal;