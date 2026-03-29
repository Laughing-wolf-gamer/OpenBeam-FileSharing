import React, { useState } from 'react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../utils/axiosInstance';
import { useAuthOverlay } from '../components/overlays/AuthOverlay';
import { useToast } from '../hooks/use-toast';

export const ForgotPasswordPage = () => {
	const { open } = useAuthOverlay();
	const [step,setStep] = useState(1);
	const [email,setEmail] = useState('');
	const [otp,setOtp] = useState('');
	const [resetToken,setResetToken] = useState('');
	const [newPassword,setNewPassword] = useState('');
	const { toast } = useToast();
	const navigate = useNavigate();
	const requestOtp = async ()=>{
		try {
			await axiosInstance.post(`auth/forgot-password`, { email });
			toast({
				title: "Success",
				description: "If account exists, OTP sent",
				variant: "success",
			});
			setStep(2);
		} catch (e){ toast({
			title: "Error",
			description: e.response?.data?.message || 'Error',
			variant: "destructive",
		}); }
	};
	const verifyOtp = async ()=>{
		try {
			const res = await axiosInstance.post(`auth/verify-reset-otp`, { email, otp });
			toast({
				title: "Success",
				description: "OTP verified",
				variant: "success",
			});
			setResetToken(res.data.resetToken);
			setStep(3);
		} catch(e){ toast({
			title: "Error",
			description: e.response?.data?.message || 'Invalid OTP',
			variant: "destructive",
		}); }
	};
	const finalize = async ()=>{
		try {
			await axiosInstance.post(`auth/reset-password`, { email, resetToken, newPassword });
			toast({
				title: "Success",
				description: "Password reset, please login",
				variant: "success",
			});
			navigate('/');
			open('/login');
		} catch(e){ toast({
			title: "Error",
			description: e.response?.data?.message || 'Reset failed',
			variant: "destructive",
		}); }
	};

	return (
		<div className="max-w-md mx-auto py-12 px-4">
			<h1 className="text-2xl font-semibold mb-6 text-gray-900 dark:text-white">Forgot Password</h1>
			{step ===1 && (
				<div className="space-y-4">
					<Input label="Email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" fullWidth />
					<Button disabled={!email} fullWidth onClick={requestOtp}>Send OTP</Button>
				</div>
			)}
			{step ===2 && (
				<div className="space-y-4">
				<p className="text-sm text-gray-600 dark:text-gray-300">Enter the 6-digit OTP sent to {email}</p>
					<Input label="OTP" value={otp} onChange={e=>setOtp(e.target.value)} maxLength={6} fullWidth />
					<Button disabled={otp.length!==6} fullWidth onClick={verifyOtp}>Verify OTP</Button>
					<Button variant="ghost" fullWidth onClick={()=>setStep(1)}>Back</Button>
				</div>
			)}
			{step ===3 && (
				<div className="space-y-4">
					<Input label="New Password" type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} fullWidth />
					<Button disabled={newPassword.length<6} fullWidth onClick={finalize}>Reset Password</Button>
				</div>
			)}
		</div>
	);
};
