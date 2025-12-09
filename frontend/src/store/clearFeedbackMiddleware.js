import { createListenerMiddleware } from '@reduxjs/toolkit';
import { pushToast } from '../store-slice/toast-slice';

export const clearGlobalError = (slice) => ({ type: `${slice}/clearError` });
export const clearGlobalMessage = (slice) => ({ type: `${slice}/clearMessage` });

const feedbackListener = createListenerMiddleware();

// Simple dedupe window
let lastToast = { msg: '', type: '', at: 0 };
const shouldDedupe = (msg, type, windowMs = 2500) => {
	const now = Date.now();
	if (lastToast.msg === msg && lastToast.type === type && now - lastToast.at < windowMs) return true;
	lastToast = { msg, type, at: now };
	return false;
};

// Success → toast only if message exists and not silenced
feedbackListener.startListening({
	matcher: (action) => action.type.endsWith('/fulfilled'),
	effect: async (action, api) => {
		// Allow silencing with meta.arg.silent === true
		if (action.meta?.arg?.silent === true) return;

		const slice = action.type.split('/')[0];
		const state = api.getState();
		const msg = action.payload?.message || state?.[slice]?.message;
		if (!msg) return; // require explicit message to avoid noise

		if (!shouldDedupe(msg, 'success')) {
			api.dispatch(pushToast({ type: 'success', message: msg, duration: 3000 }));
		}

		await new Promise((r) => setTimeout(r, 2500));
		api.dispatch(clearGlobalMessage(slice));
	},
});

// Error → toast unless aborted/paused/canceled or silenced
feedbackListener.startListening({
	matcher: (action) => action.type.endsWith('/rejected'),
	effect: async (action, api) => {
		if (action.meta?.arg?.silent === true) return;

		const slice = action.type.split('/')[0];
		const state = api.getState();
		const rawMsg =
		action.payload?.message ||
		action.error?.message ||
		state?.[slice]?.error ||
		'';

		const msg = String(rawMsg);
		if (!msg) return;

		// Skip non-problem notifications
		if (/abort|aborted|cancel|canceled|cancelled|paused/i.test(msg)) return;

		if (!shouldDedupe(msg, 'error')) {
			api.dispatch(pushToast({ type: 'error', message: msg, duration: 3500 }));
		}

		await new Promise((r) => setTimeout(r, 3000));
		api.dispatch(clearGlobalError(slice));
	},
});

export default feedbackListener;