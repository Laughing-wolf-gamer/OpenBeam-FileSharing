import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import axiosInstance from '../../utils/axiosInstance';
import { useAuth } from '../../contexts/AuthContext';
import { getUser } from '../../store-slice/auth-slice';
import { safeReturnPath, money } from '../../utils/recharge';
import { trackRecharge } from '../../utils/analytics';
import { Button } from '../ui/Button';

export default function CheckoutConfirmation() {
    const { user } = useAuth();
    const dispatch = useDispatch();
    const location = useLocation();
    const navigate = useNavigate();
    const [receipt, setReceipt] = useState(null);
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);
    const running = useRef(false);
    const started = useRef('');
    const params = new URLSearchParams(location.search);
    const checkout = params.get('checkout');
    const verify = useCallback(async () => {
        if (!user || running.current) return;
        running.current = true; setBusy(true);
        const query = new URLSearchParams(location.search);
        const payload = {};
        for (const [urlKey, key] of [['order_id', 'orderId'], ['session_id', 'sessionId'], ['payment_id', 'paymentId']]) if (query.get(urlKey)) payload[key] = query.get(urlKey);
        try {
            if (!Object.keys(payload).length) throw new Error('Missing transaction reference. Please use your payment receipt to contact support.');
            const { data } = await axiosInstance.post('/pricing/sync-checkout', payload);
            if (!data.applied || !data.receipt) { setMessage('Payment verification is pending. Check again after completing checkout.'); return; }
            await dispatch(getUser()).unwrap();
            setReceipt(data.receipt); setMessage('');
            if (data.receipt.kind === 'tokens') trackRecharge('token_purchase_completed', { placement: 'checkout-return', package_id: data.receipt.planId, token_quantity: data.receipt.tokenAmount, value: data.receipt.value, currency: data.receipt.currency, transaction_id: data.receipt.transactionId }, data.receipt.transactionId);
            window.opener?.postMessage({ type: 'openbeam:checkout-return' }, window.location.origin);
        } catch (e) { setMessage(e.response?.status === 401 ? 'Your session expired. Please sign in, then check payment status.' : e.message || 'Unable to verify payment. Please check again.'); }
        finally { running.current = false; setBusy(false); }
    }, [user, dispatch, location.search]);
    useEffect(() => {
        if (!checkout || !user || checkout === 'cancel' || started.current === location.search) return;
        started.current = location.search;
        verify();
    }, [checkout, user, verify, location.search]);
    if (!checkout) return null;
    let returnPath = '/upload';
    try { returnPath = safeReturnPath(sessionStorage.getItem('ob:recharge-return')); } catch {}
    return <section aria-label="Payment status" className="my-6 rounded-2xl border border-primary-200 bg-white p-6 dark:border-primary-800 dark:bg-gray-900">
        <h2 className="text-xl font-bold">{receipt ? (receipt.kind === 'tokens' ? 'Tokens added successfully!' : 'Subscription confirmed') : checkout === 'cancel' ? 'Checkout canceled' : 'Verifying your payment'}</h2>
        {!user && <p>Sign in to verify this transaction.</p>}
        {receipt && <div className="mt-3 space-y-2"><p>{receipt.tokenAmount} tokens purchased · Updated balance: {user?.tokenBalance ?? 'Refreshing…'}</p><p className="break-all text-sm">Transaction reference: {receipt.transactionId}</p>{Number.isFinite(receipt.value) && <p>Paid: {money(receipt.value, receipt.currency)}</p>}<Button onClick={() => { if (window.opener && !window.opener.closed) { window.opener.focus(); window.close(); } else navigate(returnPath); }}>Continue Uploading</Button><details><summary className="cursor-pointer text-sm underline">View Transaction</summary><p className="break-all text-sm">{receipt.transactionId} · Confirmed by OpenBeam</p></details></div>}
        {message && <p role="status" className="my-3">{message}</p>}
        {!receipt && checkout !== 'cancel' && <Button disabled={busy || !user} onClick={verify}>{busy ? 'Checking…' : 'Check payment status'}</Button>}
        {checkout === 'cancel' && <p className="mt-2">Your upload tab can stay open. Return there to keep working with your selected files.</p>}
    </section>;
}
