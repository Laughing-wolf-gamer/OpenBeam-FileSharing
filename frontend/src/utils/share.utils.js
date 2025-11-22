import { getExpiresTime } from '../config';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateShareBasics({ files, sendingEmails, isLocked, unlockTime, expiration, toast }) {
	if (!files || files.length === 0) {
		toast?.('error', 'Please add files to upload.');
		return false;
	}
	if (isLocked && unlockTime) {
		const unlockDate = new Date(unlockTime);
		const expiresAt = getExpiresTime(expiration);
		if (expiresAt.getTime() <= unlockDate.getTime()) {
			toast?.('error', 'Expiration time must be later than the unlock time.');
			return false;
		}
	}
	if (!sendingEmails.every(e => emailRegex.test(e))) {
		toast?.('error', 'Invalid email addresses');
		return false;
	}
	return true;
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
		deleteAfterFirstView = false,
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
		markUploadFail,
		toast,
		// ui hooks
		onBeforeFileUpload,   // (tempId, id) => void
		onFileUploaded,       // (id) => void
	} = opts;

	if (!validateShareBasics({ files, sendingEmails, isLocked, unlockTime, expiration, toast })) {
		return [];
	}

	try {
		/* createUploadAttempt?.({
			userId: userIdForUpload ?? user?._id,
			guestEmail: user ? null : guestEmail,
			recipientEmails: sendingEmails,
			files,
			note,
			zipMerged: false,
		}); */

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
				deleteAfterFirstView,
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
				deleteAfterFirstView,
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

		if (uploadedIds.length) {
			// markUploadSuccess?.({ shareIds: uploadedIds });
			toast?.('success', files.length > 1 ? 'Files uploaded successfully.' : 'File uploaded successfully.');
		} else {
			// markUploadFail?.({ errorMessage: 'Upload failed' });
			toast?.('error', 'Upload failed');
		}

		return uploadedIds;
	} catch (err) {
		// markUploadFail?.({ errorMessage: err?.message || 'Upload failed' });
		toast?.('error', err?.message || 'Upload failed');
		return [];
	}
}