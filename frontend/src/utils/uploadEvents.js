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

export const emitUploadAttempt = (payload) => emit(UploadEvents.Attempt, payload);
export const emitUploadProgress = (payload) => emit(UploadEvents.Progress, payload);
export const emitUploadSuccess = (payload) => emit(UploadEvents.Success, payload);
export const emitUploadFail = (payload) => emit(UploadEvents.Fail, payload);