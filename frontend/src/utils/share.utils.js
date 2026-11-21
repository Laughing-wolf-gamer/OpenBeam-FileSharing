import { getExpiresTime } from '../config';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function pushToast(toast, variant, message) {
	if (typeof toast !== 'function') return;
	toast({
		title: variant === 'success' ? 'Success' : 'Error',
		description: message,
		variant: variant === 'success' ? 'success' : 'destructive',
	});
}

export function validateShareBasics({ files, sendingEmails, isLocked, unlockTime, expiration, toast }) {
	if (!files || files.length === 0) {
		pushToast(toast, 'error', 'Please add files to upload.');
		return false;
	}
	if (isLocked && unlockTime) {
		const unlockDate = new Date(unlockTime);
		const expiresAt = getExpiresTime(expiration);
		if (expiresAt.getTime() <= unlockDate.getTime()) {
			pushToast(toast, 'error', 'Expiration time must be later than the unlock time.');
			return false;
		}
	}
	if (!sendingEmails.every(e => emailRegex.test(e))) {
		pushToast(toast, 'error', 'Invalid email addresses');
		return false;
	}
	return true;
}
export const generateSeoFolderId = () => {
	return `f_${Math.random().toString(36).substr(2, 9)}-${Date.now()}`;
}

export async function shareFilesSequentially(opts) {
	const {
		files,
		user,
		guestEmail,
		sendingEmails = [],
		expiration = '60m',
		isEncrypted = false,
		password = '',
		isLocked = false,
		unlockTime = null,
		deleteAfterDownload = false,
		maxAccesses = '',
		inactivityDays = '',
		autoExtend = false,
		autoExtendThreshold = 5,
		autoExtendBy = '1d',
		requiredAccess = false,
		note = '',
		// ownership/labels for DropZone
		uploadedByLabel,      // ex: `DropZone:${ownerId}`
		userIdForUpload,      // ownerId to attribute to
		// deps
		uploadFile,
		createUploadAttempt,
		markUploadSuccess,
		toast,
		// ui hooks
		onBeforeFileUpload,   // (tempId, id) => void
		onFileUploaded,       // (id) => void
	} = opts;

	if (!validateShareBasics({ files, sendingEmails, isLocked, unlockTime, expiration, toast })) {
		return [];
	}

	// Create one upload attempt per "share" session (enables server-side guest session limiting)
	if (typeof createUploadAttempt === 'function') {
		try {
			const attemptFiles = Array.isArray(files)
				? files.map((f) => ({
					id: f?.id,
					name: f?.name,
					size: typeof f?.size === 'number' ? f.size : Number(f?.size) || 0,
					type: f?.type,
				}))
				: [];
			const totalBytes = attemptFiles.reduce((s, f) => s + (f.size || 0), 0);
			await createUploadAttempt(
				{
					userId: userIdForUpload ?? user?._id ?? '',
					guestEmail: guestEmail || '',
					expiresAt: getExpiresTime(expiration),
					recipientEmails: sendingEmails,
					files: attemptFiles,
					totalBytes,
					note,
					zipMerged: false,
					// Premium flags (server will ignore for guests)
					isLocked,
					autoExtend,
					requiredAccess,
					maxAccesses,
					inactivityDays,
				},
				{ enforce: true }
			);
		} catch (err) {
			pushToast(toast, 'error', err?.message || 'Unable to start upload');
			return [];
		}
	}

	try {
		const uploadedIds = [];
		if (files.length === 1) {
			const f = files[0];
			const id = f.id;
			onBeforeFileUpload?.(id, id);

			const shareDetails = {
				id,
				uploadedBy: user ? user.email : (uploadedByLabel || guestEmail),
				file: f,
				sendingEmail: sendingEmails.length ? sendingEmails : [],
				note,
				type: f.type,
				createdAt: Date.now(),
				expiresAt: expiration,
				downloadCount: 0,
				encrypted: isEncrypted,
				password: isEncrypted ? password : '',
				isLocked,
				unlockTime: isLocked ? unlockTime : null,
				deleteAfterDownload,
				maxAccesses: maxAccesses ? parseInt(maxAccesses, 10) : null,
				inactivityDays: inactivityDays ? parseInt(inactivityDays, 10) : null,
				autoExtend,
				autoExtendThreshold: autoExtend ? parseInt(autoExtendThreshold, 10) : null,
				autoExtendBy: autoExtend ? autoExtendBy : null,
				userId: userIdForUpload ?? user?._id ?? '',
				requiredAccess: user ? requiredAccess : false,
				dropzoneFile: true,
				userIdForUpload: userIdForUpload ?? user?._id ?? '',
			};

			const { fileUrl } = (await uploadFile(shareDetails)) || {};
			if (fileUrl) {
				uploadedIds.push(id);
				onFileUploaded?.(id);
			}
		} else {
		for (const f of files) {
			const id = f.id;
			onBeforeFileUpload?.(id, id);

			const shareDetails = {
				id,
				file: f,
				uploadedBy: user ? user.email : (uploadedByLabel || guestEmail),
				sendingEmail: sendingEmails.length ? sendingEmails : [],
				note,
				type: f.type,
				createdAt: Date.now(),
				expiresAt: expiration,
				downloadCount: 0,
				encrypted: isEncrypted,
				password: isEncrypted ? password : '',
				isLocked,
				unlockTime: isLocked ? unlockTime : null,
				deleteAfterDownload,
				maxAccesses: maxAccesses ? parseInt(maxAccesses, 10) : null,
				inactivityDays: inactivityDays ? parseInt(inactivityDays, 10) : null,
				autoExtend,
				autoExtendThreshold: autoExtend ? parseInt(autoExtendThreshold, 10) : null,
				autoExtendBy: autoExtend ? autoExtendBy : null,
				userId: userIdForUpload ?? user?._id ?? '',
				requiredAccess: user ? requiredAccess : false,
				dropzoneFile: true,
				userIdForUpload: userIdForUpload ?? user?._id ?? '',
			};

			const { fileUrl } = (await uploadFile(shareDetails)) || {};
			if (fileUrl) {
				uploadedIds.push(id);
				onFileUploaded?.(id);
			} else {
				break;
			}
		}
		}

		if (uploadedIds.length === files.length && markUploadSuccess) {
			await markUploadSuccess({ shareIds: uploadedIds }).catch(() => {});
		}
		if (uploadedIds.length) {
			pushToast(toast, 'success', files.length > 1 ? 'Files uploaded successfully.' : 'File uploaded successfully.');
		} else {
			pushToast(toast, 'error', 'Upload failed');
		}

		return uploadedIds;
	} catch (err) {
		pushToast(toast, 'error', err?.message || 'Upload failed');
		return [];
	}
}