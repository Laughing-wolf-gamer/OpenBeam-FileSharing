import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLocation } from 'react-router-dom';
import axiosInstance from '../../utils/axiosInstance';
import { openRecharge } from '../../utils/recharge';
import { getUser } from '../../store-slice/auth-slice';
import { useDispatch } from 'react-redux';
import WorkspaceUpgradeBanner from './WorkspaceUpgradeBanner';

export default function TokenConversionPrompts() {
    const { user } = useAuth();
    const dispatch = useDispatch();
    const location = useLocation();
    const [status, setStatus] = useState(null);
    const [success, setSuccess] = useState(false);
    const [dismissed, setDismissed] = useState(false);
    const userId = user?._id || user?.id;
    const snoozeKey = `ob:token-prompt:${userId}`;
    useEffect(() => {
        setStatus(null);
        try { setDismissed(Number(localStorage.getItem(snoozeKey)) > Date.now()); } catch {}
        if (!userId) return;
        let active = true;
        axiosInstance.get('/pricing/recharge-status').then(({ data }) => { if (active) setStatus(data); }).catch(() => {});
        return () => { active = false; };
    }, [userId, user?.tokenBalance, snoozeKey]);
    useEffect(() => { setSuccess(false); }, [userId]);
    useEffect(() => {
        const onSuccess = () => { setSuccess(true); dispatch(getUser()); };
        window.addEventListener('upload:success', onSuccess);
        return () => window.removeEventListener('upload:success', onSuccess);
    }, [dispatch]);
    const nearUpload = ['/upload', '/folder-upload', '/dashboard', '/profile', '/'].includes(location.pathname);
    if (!user || user.hasActiveSubscription || dismissed || !nearUpload || !status) return null;
    const low = status.balance <= status.lowThreshold;
    if (!low && !success && !status.frequentUser) return null;
    return <aside aria-label="Upload tokens recommendation" className="fixed bottom-4 left-4 z-40 max-h-[45dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-xl border bg-white p-4 shadow-lg dark:border-gray-700 dark:bg-gray-900 dark:text-white">
        <button aria-label="Dismiss token recommendation for 24 hours" className="absolute right-2 top-2 p-2" onClick={() => { setDismissed(true); try { localStorage.setItem(snoozeKey, String(Date.now() + 86400000)); } catch {} }}><X className="h-4 w-4" /></button>
        <h3 className="pr-6 font-semibold">{low ? 'Running low on tokens?' : 'Need to share more files?'}</h3>
        <p className="my-2 text-sm text-gray-600 dark:text-gray-300">{status.balance} tokens available. {low ? 'Recharge your balance to keep sharing files.' : 'Keep sharing with additional upload tokens.'}</p>
        <button className="mb-3 text-sm font-semibold text-primary-600" onClick={() => openRecharge(success ? 'upload-success' : 'low-balance')}>Buy More Tokens</button>
        {status.frequentUser && <WorkspaceUpgradeBanner context="frequent-user" />}
    </aside>;
}
