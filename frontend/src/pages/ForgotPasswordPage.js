import React, { useState } from 'react';
import { ArrowLeft, Mail, KeyRound, ShieldCheck, Check, CheckCircle2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../utils/axiosInstance';
import { useAuthOverlay } from '../components/overlays/AuthOverlay';

const steps = ['Your email', 'Verify code', 'New password'];
const titles = ['Forgot your password?', 'Check your inbox', 'Choose a new password'];
const icons = [Mail, ShieldCheck, KeyRound];

export const ForgotPasswordPage = () => {
    const { open } = useAuthOverlay();
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [resetToken, setResetToken] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [busy, setBusy] = useState('');
    const [feedback, setFeedback] = useState(null);
    const [complete, setComplete] = useState(false);
    const normalizedEmail = email.trim().toLowerCase();
    const Icon = complete ? CheckCircle2 : icons[step - 1];
    const goToLogin = () => { navigate('/'); open('login'); };
    const request = async (action) => {
        if (busy) return;
        setFeedback(null);
        if (action === 'reset' && newPassword !== confirmation) {
            setFeedback({ error:true, text:'Your passwords do not match.' });
            return;
        }
        setBusy(action);
        try {
            if (action === 'send' || action === 'resend') {
                await axiosInstance.post('auth/forgot-password', { email:normalizedEmail });
                setOtp('');
                setStep(2);
                setFeedback({ error:false, text:'If an account exists for this email, a new code is on its way.' });
            } else if (action === 'verify') {
                const response = await axiosInstance.post('auth/verify-reset-otp', { email:normalizedEmail, otp });
                setResetToken(response.data.resetToken);
                setStep(3);
            } else {
                await axiosInstance.post('auth/reset-password', { email:normalizedEmail, resetToken, newPassword });
                setNewPassword('');
                setConfirmation('');
                setResetToken('');
                setComplete(true);
            }
        } catch (error) {
            setFeedback({ error:true, text:error.response?.data?.message || 'Unable to connect. Please try again.' });
        } finally { setBusy(''); }
    };
    return <main className="relative flex min-h-[75vh] items-center justify-center overflow-hidden bg-gray-50 px-4 py-12 sm:py-16 dark:bg-gray-950">
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-12 h-72 w-72 -translate-x-1/2 rounded-full bg-primary-200/30 blur-3xl dark:bg-primary-900/20" />
        <div className="relative w-full max-w-md">
            <button type="button" onClick={goToLogin} className="mb-6 inline-flex items-center gap-2 rounded text-sm font-medium text-gray-500 hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-gray-400"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Back to sign in</button>
            <section aria-labelledby="reset-title" className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xl shadow-gray-200/40 sm:p-8 dark:border-gray-800 dark:bg-gray-900 dark:shadow-none">
                {!complete && <ol aria-label="Password reset progress" className="mb-8 flex items-start">
                    {steps.map((label, index) => <li key={label} aria-current={step === index + 1 ? 'step' : undefined} className="relative flex flex-1 flex-col items-center gap-2 text-center">
                        {index < 2 && <span aria-hidden="true" className={`absolute left-1/2 top-4 h-px w-full ${step > index + 1 ? 'bg-primary-500' : 'bg-gray-200 dark:bg-gray-700'}`} />}
                        <span className={`relative flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${step >= index + 1 ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-400 dark:bg-gray-800'}`}>{step > index + 1 ? <Check className="h-4 w-4" aria-hidden="true" /> : index + 1}</span>
                        <span className={`text-xs ${step === index + 1 ? 'font-semibold text-primary-600 dark:text-primary-400' : 'text-gray-500 dark:text-gray-400'}`}>{label}</span>
                    </li>)}
                </ol>}
                <div className="mb-6 text-center">
                    <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${complete ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400' : 'bg-primary-50 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400'}`}><Icon className="h-7 w-7" aria-hidden="true" /></div>
                    <h1 id="reset-title" className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">{complete ? 'Password updated' : titles[step - 1]}</h1>
                    <p className="mt-2 break-words text-sm leading-relaxed text-gray-500 dark:text-gray-400">{complete ? 'You can now sign in with your new password.' : step === 1 ? 'Enter your email and we will send you a reset code.' : step === 2 ? <>Enter the 6-digit code for <strong className="font-medium text-gray-700 dark:text-gray-200">{normalizedEmail}</strong>.</> : 'Use a strong password that you do not use elsewhere.'}</p>
                </div>
                {complete ? <Button fullWidth onClick={goToLogin}>Sign in</Button> : <form onSubmit={e => { e.preventDefault(); request(step === 1 ? 'send' : step === 2 ? 'verify' : 'reset'); }}>
                    {step === 1 && <Input id="reset-email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required disabled={!!busy} fullWidth leftIcon={<Mail className="h-4 w-4" />} className="border" />}
                    {step === 2 && <Input id="reset-code" label="Verification code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="000000" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ''))} required disabled={!!busy} fullWidth helperText="Your code expires after 10 minutes." className="border text-center font-mono text-xl tracking-[0.5em]" />}
                    {step === 3 && <>
                        <Input id="reset-password" label="New password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} minLength={8} maxLength={72} required disabled={!!busy} fullWidth helperText="Use 8 to 72 characters." className="border" />
                        <Input id="reset-confirmation" label="Confirm new password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={confirmation} onChange={e => setConfirmation(e.target.value)} minLength={8} maxLength={72} required disabled={!!busy} fullWidth className="border" />
                        <button type="button" onClick={() => setShowPassword(value => !value)} aria-pressed={showPassword} className="mb-5 inline-flex items-center gap-2 rounded text-sm text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-gray-400">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}{showPassword ? 'Hide passwords' : 'Show passwords'}</button>
                    </>}
                    {feedback && <div role={feedback.error ? 'alert' : 'status'} className={`mb-4 flex items-start gap-2 rounded-lg p-3 text-sm ${feedback.error ? 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300' : 'bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300'}`}><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /><span>{feedback.text}</span></div>}
                    <Button type="submit" fullWidth isLoading={!!busy && busy !== 'resend'} disabled={!!busy || (step === 2 && otp.length !== 6)}>{step === 1 ? 'Send reset code' : step === 2 ? 'Verify code' : 'Reset password'}</Button>
                    {step === 2 && <>
                        <div className="mt-4 flex flex-wrap items-center justify-center gap-1 text-sm text-gray-500 dark:text-gray-400"><span>Didn't receive a code?</span><Button variant="link" size="sm" type="button" disabled={!!busy} isLoading={busy === 'resend'} onClick={() => request('resend')}>Resend code</Button></div>
                        <Button type="button" variant="ghost" fullWidth className="mt-2" disabled={!!busy} onClick={() => { setStep(1); setOtp(''); setResetToken(''); setFeedback(null); }}>Use a different email</Button>
                    </>}
                </form>}
            </section>
            <p className="mt-6 text-center text-xs text-gray-400 dark:text-gray-500">Secure account recovery by OpenBeam</p>
        </div>
    </main>;
};
