import { useState, useCallback } from 'react';
import { BASE_URL } from '../config';

// Hook to request access for a protected file and manage OTP state
export const useFileAccessRequest = (id, toast) => {
	const [requestAccessLoading, setRequestAccessLoading] = useState(false);
	const [otpSentAccess, setOtpSentAccess] = useState(false);
	const [otp, setOtp] = useState('');

	const requestAccess = useCallback(async () => {
		if (requestAccessLoading || otpSentAccess) return;
		setRequestAccessLoading(true);
		try {
			const resp = await fetch(`${BASE_URL}/downloads/request-access/${id}`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
			});
			if (resp.ok) {
				const json = await resp.json();
				if (json.otpSent) {
					setOtpSentAccess(true);
					setOtp(json.otp);
					toast?.({
						title: 'Success',
						description: 'Request access sent',
						variant: 'success',
					});
				}
			}
		} catch (error) {
			toast?.({
				title: 'Error',
				description: 'Failed to request access',
				variant: 'destructive',
			});
		} finally {
			setRequestAccessLoading(false);
		}
	}, [id, toast, requestAccessLoading, otpSentAccess]);

	const resetAccessState = useCallback(() => {
		setRequestAccessLoading(false);
		setOtpSentAccess(false);
		setOtp('');
	}, []);

	return {
		requestAccess,
		requestAccessLoading,
		otpSentAccess,
		otp,
		resetAccessState,
	};
};

export default useFileAccessRequest;
