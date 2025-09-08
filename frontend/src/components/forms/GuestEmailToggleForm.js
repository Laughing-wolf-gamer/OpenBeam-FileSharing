import React, { useMemo, useState, useEffect } from 'react';

function Switch({ checked, onChange, label }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${
                checked ? 'bg-indigo-600' : 'bg-gray-300 dark:bg-gray-700'
            }`}
            title={label}
        >
            <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                    checked ? 'translate-x-5' : 'translate-x-1'
                }`}
            />
        </button>
    );
}

export default function GuestEmailToggleForm({
    // Callbacks (wire to your API)
    onSubmit,                 // (email) => Promise<void>
    requestOtp,               // (email) => Promise<void>
    verifyOtp,                // (email, otp) => Promise<boolean>

    // Options
    initialMode = 'simple',   // 'simple' | 'otp'
    disabled = false,
    className = ''
}) {
    const [modeOtp, setModeOtp] = useState(initialMode === 'otp');
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [step, setStep] = useState('email'); // 'email' | 'otp'
    const [working, setWorking] = useState(false);
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const [resendIn, setResendIn] = useState(0);

    // Basic email validity
    const isValidEmail = useMemo(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), [email]);

    // Resend countdown
    useEffect(() => {
        if (resendIn <= 0) return;
        const t = setInterval(() => setResendIn(s => Math.max(0, s - 1)), 1000);
        return () => clearInterval(t);
    }, [resendIn]);

    const resetFlow = () => {
        setOtp('');
        setStep('email');
        setError('');
        setInfo('');
        setResendIn(0);
    };

    const handleToggleMode = (next) => {
        setModeOtp(next);
        resetFlow();
    };

    const handleSendOtp = async () => {
        setError('');
        setInfo('');
        if (!isValidEmail) {
            setError('Enter a valid email');
            return;
        }
        try {
            setWorking(true);
            await requestOtp?.(email);
            setStep('otp');
            setInfo('OTP sent to your email');
            setResendIn(30); // cooldown for resend
        } catch (e) {
            setError(e?.message || 'Failed to send OTP');
        } finally {
            setWorking(false);
        }
    };

    const handleVerifyOtp = async () => {
        setError('');
        setInfo('');
        if (!otp || otp.length < 4) {
            setError('Enter the OTP code');
            return;
        }
        try {
            setWorking(true);
            const ok = await verifyOtp?.(email, otp);
            if (!ok) {
                setError('Invalid OTP. Try again.');
                return;
            }
            await onSubmit?.(email);
            setInfo('Email verified and submitted');
        } catch (e) {
            setError(e?.message || 'Verification failed');
        } finally {
            setWorking(false);
        }
    };

    const handleSimpleSubmit = async () => {
        setError('');
        setInfo('');
        if (!isValidEmail) {
            setError('Enter a valid email');
            return;
        }
        try {
            setWorking(true);
            await onSubmit?.(email);
            setInfo('Email submitted');
        } catch (e) {
            setError(e?.message || 'Submit failed');
        } finally {
            setWorking(false);
        }
    };

    const handleResend = async () => {
        if (resendIn > 0) return;
        await handleSendOtp();
    };

    return (
        <div className={`w-full max-w-md ${className}`}>
            <div className="flex items-center gap-3 mb-3">
                <Switch checked={modeOtp} onChange={handleToggleMode} label="Use OTP verification" />
                <span className="text-sm text-gray-700 dark:text-gray-200">
                    {modeOtp ? 'OTP verification enabled' : 'Simple email submit'}
                </span>
            </div>

            <div className="space-y-3">
                <label className="block">
                    <span className="text-sm text-gray-700 dark:text-gray-200">Guest email</span>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="guest@example.com"
                        disabled={disabled || working || (modeOtp && step === 'otp')}
                        className="mt-1 w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                </label>

                {modeOtp ? (
                    step === 'email' ? (
                        <button
                            type="button"
                            disabled={disabled || working || !isValidEmail}
                            onClick={handleSendOtp}
                            className="w-full rounded-md bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white py-2"
                        >
                            {working ? 'Sending…' : 'Send OTP'}
                        </button>
                    ) : (
                        <div className="space-y-3">
                            <label className="block">
                                <span className="text-sm text-gray-700 dark:text-gray-200">Enter OTP</span>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value)}
                                    maxLength={8}
                                    placeholder="Enter the code"
                                    disabled={disabled || working}
                                    className="mt-1 w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 tracking-widest"
                                />
                            </label>
                            <div className="flex items-center justify-between">
                                <button
                                    type="button"
                                    onClick={handleResend}
                                    disabled={disabled || working || resendIn > 0}
                                    className="text-sm text-indigo-600 hover:underline disabled:opacity-50"
                                >
                                    {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend OTP'}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleVerifyOtp}
                                    disabled={disabled || working || !otp}
                                    className="rounded-md bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white px-4 py-2"
                                >
                                    {working ? 'Verifying…' : 'Verify & Submit'}
                                </button>
                            </div>
                        </div>
                    )
                ) : (
                    <button
                        type="button"
                        disabled={disabled || working || !isValidEmail}
                        onClick={handleSimpleSubmit}
                        className="w-full rounded-md bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white py-2"
                    >
                        {working ? 'Submitting…' : 'Submit Email'}
                    </button>
                )}

                {error && <p className="text-sm text-red-600">{error}</p>}
                {info && <p className="text-sm text-green-600">{info}</p>}
            </div>
        </div>
    );
}