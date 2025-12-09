import { useEffect, useState } from 'react';
import axios from 'axios';
import { CheckCircle, RefreshCw, X } from 'lucide-react';
import { BASE_URL } from '../../config';
import logger from '../../utils/logger.utils';
import axiosInstance from '../../utils/axiosInstance';

const CaptchaInput = ({ isVerifyied = false, onVerify }) => {
	const [svg, setSvg] = useState('');
	const [captchaId, setCaptchaId] = useState('');
	const [input, setInput] = useState('');
	const [error, setError] = useState('');
	const [isVerifying, setIsVerifying] = useState(false);

	const fetchCaptcha = async () => {
		try {
			const res = await axiosInstance.get(`/captcha/get-captcha`);

			setSvg(res.data.data);
			setCaptchaId(res.data.id);
			setInput('');
			setError('');
			onVerify?.(false);
		} catch (err) {
			logger.error(err);
			setError('❌ Failed to load CAPTCHA');
		}
	};

	useEffect(() => {
		fetchCaptcha();
	}, []);

	const handleVerify = async () => {
		if (!input.trim()) {
			setError('Please enter the CAPTCHA');
			return;
		}

		setIsVerifying(true);
		try {
			const res = await axios.post(
				`${BASE_URL}/captcha/verify-captcha`,
				{ captcha: input.trim(), id: captchaId },
				{ withCredentials: true }
			);

			if (res.data.success) {
				onVerify?.(true);
				setError('');
			} else {
				setError(res.data.message || 'Incorrect CAPTCHA');
				onVerify?.(false);
				fetchCaptcha();
			}
		} catch {
			setError('Verification failed');
			fetchCaptcha();
		} finally {
			setIsVerifying(false);
		}
	};

	return (
		<div className="space-y-2">
			<div className="flex items-center justify-between">
				<span className="text-sm font-medium text-gray-700 dark:text-gray-300">CAPTCHA</span>
				<button
					type="button"
					onClick={fetchCaptcha}
					className="flex items-center text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400"
				>
					<RefreshCw className="w-3.5 h-3.5 mr-1" />
					Refresh
				</button>
			</div>

			<div
                className="w-full border border-gray-300 rounded-md p-2 bg-white dark:bg-gray-800
                    [&>svg]:w-full [&>svg]:h-auto [&>svg]:max-w-full [&>svg]:block"
                dangerouslySetInnerHTML={{ __html: svg }}
            />

			<div className="flex gap-2 items-center">
				<input
					type="text"
					placeholder="Enter CAPTCHA"
					value={input}
					onChange={(e) => setInput(e.target.value)}
					className="border border-gray-300 dark:border-gray-700 rounded-md p-2 w-full text-sm bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100"
				/>
				<button
					type="button"
					onClick={handleVerify}
					disabled={isVerifying || isVerifyied}
					className={`flex items-center gap-1 px-3 py-2 rounded text-sm transition ${
						isVerifyied
							? 'bg-green-600 text-white cursor-default'
							: 'bg-primary-600 hover:bg-primary-700 text-white'
					}`}
				>
					{isVerifyied ? (
						<>
							<CheckCircle className="w-4 h-4" />
							Verified
						</>
					) : isVerifying ? (
						<span className="animate-pulse">Verifying...</span>
					) : (
						<>
							<CheckCircle className="w-4 h-4" />
							Verify
						</>
					)}
				</button>
			</div>

			{error && (
				<p className="text-sm text-red-500 flex items-center gap-1">
					<X className="w-4 h-4" />
					{error}
				</p>
			)}
		</div>
	);
};

export default CaptchaInput;
