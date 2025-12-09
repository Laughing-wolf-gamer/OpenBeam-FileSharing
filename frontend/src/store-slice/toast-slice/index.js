import { createSlice, nanoid } from '@reduxjs/toolkit';

const slice = createSlice({
	name: 'toasts',
	initialState: { queue: [] },
	reducers: {
		pushToast: {
			reducer(state, action) {
				const next = action.payload;
				const last = state.queue[state.queue.length - 1];
				// Dedupe identical consecutive toasts
				if (last && last.type === next.type && last.message === next.message) return;
				// Cap queue length to avoid burst
				if (state.queue.length >= 3) state.queue.shift();
				state.queue.push(next);
			},
			prepare({ type = 'info', message, duration = 3500 }) {
				return { payload: { id: nanoid(), type, message, duration } };
			},
		},
		popToast(state) {
			state.queue.shift();
		},
		clearToasts(state) {
			state.queue = [];
		},
	},
});

export const { pushToast, popToast, clearToasts } = slice.actions;
export default slice.reducer;