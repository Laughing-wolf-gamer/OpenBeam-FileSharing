import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch } from 'react-redux';
import { MailCheck, ChevronDown, ShieldCheck, CheckCircle2, AlertCircle, Minus, Gift, ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getUser } from '../../store-slice/auth-slice';
import axiosInstance from '../../utils/axiosInstance';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';

export default function EmailVerificationNotice() {
    const { user } = useAuth();
    const dispatch = useDispatch();
    const [expanded, setExpanded] = useState(false);
    const [code, setCode] = useState('');
    const [feedback, setFeedback] = useState(null);
    const [busy, setBusy] = useState('');
    const [complete, setComplete] = useState(false);
    const [recommended, setRecommended] = useState(false);
    const [dismissed, setDismissed] = useState(false);
    useEffect(() => {
        setExpanded(false); setDismissed(false); setCode('');
        setFeedback(null); setComplete(false); setRecommended(false);
    }, [user?.email]);
    useEffect(() => {
        if (!user || user.emailVerifiedAt) return;
        const recommend = () => {
            setRecommended(true);
            setDismissed(false);
            setExpanded(true);
        };
        window.addEventListener('email-verification:recommend', recommend);
        return () => window.removeEventListener('email-verification:recommend', recommend);
    }, [user]);
    useEffect(() => {
        if (expanded && !dismissed) document.getElementById('signup-verification-code')?.focus();
    }, [expanded, dismissed]);
    if (!user || user.emailVerifiedAt || typeof document === 'undefined') return null;
    if (dismissed) return createPortal(
        <button type="button" aria-label="Verify email to get 500 free tokens" aria-expanded="false" aria-controls="email-verification-panel" onClick={() => { setDismissed(false); setExpanded(true); }} className="fixed bottom-4 right-4 z-[1100] flex max-w-[calc(100%-2rem)] items-center gap-3 rounded-2xl border border-primary-400 bg-primary-600 px-4 py-3 text-left text-white shadow-xl transition hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500">
            <Gift className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span><span className="block text-sm font-bold">Claim 500 free tokens</span><span className="block text-xs text-white/80">Verify your email · Continue anytime</span></span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>, document.body
    );
    const submit = async (resend) => {
        if (busy) return;
        setBusy(resend ? 'resend' : 'verify');
        setFeedback(null);
        try {
            const response = await axiosInstance.post(resend ? '/auth/resend-verification' : '/auth/verify-email', resend ? {} : { code:code.trim() });
            setFeedback({ text:response.data.message, error:false });
            if (!resend) { setComplete(true); dispatch(getUser()); }
        } catch (error) {
            setFeedback({ text:error.response?.data?.message || 'Unable to connect. Please try again.', error:true });
        } finally { setBusy(''); }
    };
    return createPortal(<section aria-label="Email verification" className="fixed bottom-4 right-4 z-[1100] max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-primary-200 bg-white shadow-2xl dark:border-primary-800 dark:bg-gray-900">
        <button type="button" aria-label="Minimize email verification" title="Minimize — reopen anytime to claim your tokens" onClick={() => setDismissed(true)} className="absolute right-3 top-3 z-10 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"><Minus className="h-4 w-4" aria-hidden="true" /></button>
        <div className="bg-gradient-to-br from-primary-600 to-violet-600 p-5 pr-14 text-white">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/80"><Gift className="h-4 w-4" aria-hidden="true" />Your welcome reward</div>
            <p className="mt-3 text-4xl font-extrabold tracking-tight">500 <span className="text-xl font-semibold">free tokens</span></p>
            <p className="mt-2 max-w-xs text-sm text-white/90">One quick email check to unlock your welcome tokens. No payment needed.</p>
        </div>
        <div className="relative p-4">

            <div className="flex flex-col gap-4">
                <div className="flex min-w-0 items-start gap-3">
                    <div className="shrink-0 rounded-lg bg-amber-100 p-2.5 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
                        <MailCheck className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wide text-primary-700 dark:text-primary-300">Unlock your welcome reward</p>
                        <p className="mt-1 text-base font-semibold text-gray-900 dark:text-white">Verify your email to claim your free tokens</p>
                        <p className="mt-1 break-words text-sm text-gray-600 dark:text-gray-300">We sent a verification code to {user.email}. Verify your address to receive 500 free tokens.</p>
                        {recommended && <p role="status" className="mt-2 text-sm font-medium text-amber-800 dark:text-amber-300">You have no tokens for this upload. Verify your email to get 500 free tokens, then try your upload again.</p>}
                    </div>
                </div>
                <Button type="button" variant="primary" size="md" className="w-full shrink-0" aria-expanded={expanded} aria-controls="email-verification-panel" onClick={() => setExpanded(value => !value)} rightIcon={<ChevronDown aria-hidden="true" className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />}>{expanded ? 'Hide verification' : 'Verify email'}</Button>
            </div>
            <ol aria-label="How to claim your free tokens" className="mt-4 grid grid-cols-3 gap-2 text-center text-xs text-gray-600 dark:text-gray-300">
                {['Check your inbox', 'Enter your code', 'Get 500 tokens'].map((step, index) => <li key={step} className="rounded-xl bg-gray-50 px-2 py-3 dark:bg-gray-800"><span className="mx-auto mb-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 font-bold text-primary-700 dark:bg-primary-900 dark:text-primary-200">{index + 1}</span>{step}</li>)}
            </ol>
            {expanded && <div id="email-verification-panel" className="mt-4 border-t border-gray-200 pt-4 dark:border-gray-700">
                <div className="mb-5 flex items-start gap-3">
                    <div className="rounded-xl bg-primary-50 p-3 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400"><ShieldCheck className="h-6 w-6" aria-hidden="true" /></div>
                    <div className="min-w-0"><h2 className="font-semibold text-gray-900 dark:text-white">{complete ? 'Email verified' : 'Check your inbox'}</h2><p className="mt-1 break-words text-sm text-gray-500 dark:text-gray-400">{complete ? 'Your free tokens are ready to use.' : <>Paste the verification code sent to <strong className="font-medium text-gray-700 dark:text-gray-200">{user.email}</strong>.</>}</p></div>
                </div>
                {!complete && <form onSubmit={e => { e.preventDefault(); submit(false); }}>
                    <Input id="signup-verification-code" label="Verification code" autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} value={code} onChange={e => setCode(e.target.value)} maxLength={48} required fullWidth className="border font-mono text-sm" placeholder="Paste your code here" helperText="The code expires after 30 minutes." disabled={!!busy} />
                    <Button fullWidth type="submit" isLoading={busy === 'verify'} disabled={!!busy || !code.trim()}>Verify email<span className="ml-1">&amp; claim 500 tokens</span></Button>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-1 text-sm text-gray-500 dark:text-gray-400"><span>Didn't receive the email?</span><Button variant="link" size="sm" disabled={!!busy} isLoading={busy === 'resend'} type="button" onClick={() => submit(true)}>Resend code</Button></div>
                    <p className="mt-2 text-center text-xs text-gray-400 dark:text-gray-500">Check your spam folder, too.</p>
                </form>}
                {feedback && <div role={feedback.error ? 'alert' : 'status'} className={`mt-4 flex items-start gap-2 rounded-lg p-3 text-sm ${feedback.error ? 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300'}`}>{feedback.error ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}<span>{feedback.text}</span></div>}
            </div>}
        </div>
    </section>, document.body);
}
