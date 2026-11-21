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