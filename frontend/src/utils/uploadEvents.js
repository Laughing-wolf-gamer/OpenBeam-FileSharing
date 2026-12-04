import { trackConversion } from './analytics';
import { isBrowser } from "./browser";

export const UploadEvents = {
	Attempt: 'upload:attempt',
	Progress: 'upload:progress',
	Success: 'upload:success',
	Fail: 'upload:fail',
};

const emit = (type, detail) => {
	try {
		if(!isBrowser) return;
		window.dispatchEvent(new CustomEvent(type, { detail }));
	} catch {}
};

export const emitUploadAttempt = (payload) => {
    trackConversion('upload_started', payload?.attempt?._id);
    emit(UploadEvents.Attempt, payload);
};
export const emitUploadProgress = (payload) => emit(UploadEvents.Progress, payload);
export const emitUploadSuccess = (payload) => {
    if (payload?.conversionRecorded && payload.attempt?._id) trackConversion('upload_completed', payload.attempt._id);
    emit(UploadEvents.Success, payload);
};
export const emitUploadFail = (payload) => emit(UploadEvents.Fail, payload);

export const promptUploadSignIn = (error) => {
	const reason = error?.code === 'MAX_FILES_LIMIT'
		? 'This selection exceeds the guest file limit. Sign in to upload more files in one transfer.'
		: error?.code === 'GUEST_UPLOAD_SESSION_LIMIT'
			? 'You’ve reached the guest upload limit. Sign in to start another upload.'
			: 'This guest upload was rate-limited. Sign in to continue with your account.';
	emit('auth:open-login', { reason });
};
