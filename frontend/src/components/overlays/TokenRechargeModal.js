import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch } from 'react-redux';
import { X, CheckCircle2, Check, Info, ArrowRight, ShieldCheck } from 'lucide-react';
import axiosInstance from '../../utils/axiosInstance';
import { useAuth } from '../../contexts/AuthContext';
import { useAuthOverlay } from './AuthOverlay';
import { getUser } from '../../store-slice/auth-slice';
import { money, recommendPackage } from '../../utils/recharge';
import { trackRecharge } from '../../utils/analytics';
import WorkspaceUpgradeBanner from '../layouts/WorkspaceUpgradeBanner';
import { Button } from '../ui/Button';
import TokenCoins from '../ui/TokenCoins';

export default function TokenRechargeModal({ request, close }) {
    const { user } = useAuth();
    const { open: openAuth } = useAuthOverlay();
    const dispatch = useDispatch();
    const [options, setOptions] = useState(null);
    const [selected, setSelected] = useState(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [receipt, setReceipt] = useState(null);
    const [pending, setPending] = useState(false);
    const intent = useRef(null);
    const checkoutWindow = useRef(null);
    const checkoutUrl = useRef(null);
    const checking = useRef(false);
    const starting = useRef(false);
    const requestKey = useRef(null);
    const panel = useRef(null);
    const balance = options?.balance ?? user?.tokenBalance;
    const shortfall = request.requiredTokens == null ? 0 : Math.max(0, request.requiredTokens - (request.tokenBalance ?? balance ?? 0));
    const placement = request.placement || 'upload-shortfall';
    const packages = options?.packages || [];
    const bestValue = packages.length > 1 && packages.every(pack => pack.currency === packages[0].currency) && new Set(packages.map(pack => pack.value / pack.tokenAmount)).size > 1
        ? [...packages].sort((a, b) => a.value / a.tokenAmount - b.value / b.tokenAmount)[0] : null;
    const storageKey = `ob:checkout-pending:${user?._id || user?.id}`;
    useEffect(() => {
        try {
            const saved = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
            if (saved && Date.now() - saved.createdAt < 86400000) { intent.current = saved.payload; checkoutUrl.current = saved.url || null; setPending(true); }
        } catch {}
    }, [storageKey]);
    const load = useCallback(async () => {
        setError(''); setOptions(null);
        if (!user) return;
        try {
            const { data } = await axiosInstance.get('/pricing/recharge-options');
            setOptions(data);
            setSelected(recommendPackage(data.packages, shortfall) || data.packages[0] || null);
        } catch (e) { setError(e.response?.status === 401 ? 'Your session expired. Sign in again to recharge.' : 'Unable to load token packages. Please try again.'); }
    }, [user, shortfall]);
    useEffect(() => { load(); }, [load]);
    useEffect(() => {
        trackRecharge('token_recharge_prompt_viewed', { placement });
        const previous = document.activeElement;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        panel.current?.focus();
        const onKey = e => {
            if (e.key === 'Escape') close();
            if (e.key !== 'Tab') return;
            const nodes = panel.current?.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]');
            if (!nodes?.length) return;
            const first = nodes[0], last = nodes[nodes.length - 1];
            if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && (document.activeElement === last || document.activeElement === panel.current)) { e.preventDefault(); first.focus(); }
        };
        window.addEventListener('keydown', onKey);
        return () => { document.body.style.overflow = overflow; window.removeEventListener('keydown', onKey); previous?.focus?.(); };
    }, [close, placement]);
    const verify = useCallback(async () => {
        if (!intent.current || checking.current) return 'unavailable';
        checking.current = true; setBusy(true); setError('');
        try {
            const { data } = await axiosInstance.post('/pricing/sync-checkout', intent.current);
            if (!data.applied || !data.receipt) {
                if (data.canRestart) {
                    setPending(false); intent.current = null; requestKey.current = null;
                    try { sessionStorage.removeItem(storageKey); } catch {}
                    setError('Checkout was canceled, expired, or failed. You can start a new checkout.');
                    trackRecharge('token_purchase_failed', { placement });
                } else setError('Payment is not confirmed yet. Complete checkout, then check again.');
                return 'unconfirmed';
            }
            await dispatch(getUser()).unwrap();
            setReceipt(data.receipt); setPending(false);
            try { sessionStorage.removeItem(storageKey); } catch {}
            if (data.receipt.kind === 'tokens') trackRecharge('token_purchase_completed', { placement, package_id: data.receipt.planId, token_quantity: data.receipt.tokenAmount, value: data.receipt.value, currency: data.receipt.currency, transaction_id: data.receipt.transactionId }, data.receipt.transactionId);
            return 'confirmed';
        } catch (e) { setError(e.response?.status === 401 ? 'Sign in again to verify your payment.' : 'Unable to verify payment yet. You can safely check again.'); return 'unavailable'; }
        finally { checking.current = false; setBusy(false); }
    }, [dispatch, placement, storageKey]);
    const restartCheckout = async () => {
        // Check for a late payment before offering another order. Keep provider records intact.
        const result = await verify();
        if (result !== 'unconfirmed') return;
        try { checkoutWindow.current?.close(); } catch {}
        checkoutWindow.current = null; checkoutUrl.current = null;
        intent.current = null; requestKey.current = null;
        setPending(false);
        try { sessionStorage.removeItem(storageKey); } catch {}
        setError('You can choose a package and try checkout again. If you already submitted a payment, wait for confirmation before paying again.');
    };
    const reopenCheckout = () => {
        if (!checkoutUrl.current || !/^https:\/\//i.test(checkoutUrl.current)) return;
        checkoutWindow.current = window.open(checkoutUrl.current, 'openbeam-checkout', 'width=900,height=800');
        if (!checkoutWindow.current) setError('Allow pop-ups to reopen your existing checkout.');
    };
    useEffect(() => {
        const onReturn = e => {
            if (e.origin !== window.location.origin || e.source !== checkoutWindow.current || e.data?.type !== 'openbeam:checkout-return') return;
            verify();
        };
        window.addEventListener('message', onReturn);
        return () => window.removeEventListener('message', onReturn);
    }, [verify]);
    const checkout = async () => {
        if (!selected || starting.current || pending) return;
        starting.current = true; setBusy(true); setError('');
        // Open during the user gesture. Never navigate away from in-memory selected files.
        const popup = window.open('about:blank', 'openbeam-checkout', 'width=900,height=800');
        if (!popup) { starting.current = false; setBusy(false); setError('Allow pop-ups to open secure checkout while keeping your selected files here.'); return; }
        checkoutWindow.current = popup;
        try {
            popup.document.title = 'Opening secure checkout…';
            popup.document.body.textContent = 'Opening secure checkout. Keep your upload tab open.';
            requestKey.current = requestKey.current || `${Date.now()}-${crypto.randomUUID()}`;
            try { sessionStorage.setItem('ob:recharge-return', window.location.pathname + window.location.search); } catch {}
            const { data } = await axiosInstance.post('/pricing/create-checkout-session', { planId: selected._id }, { headers: { 'X-Checkout-Intent': requestKey.current } });
            const url = data.checkoutUrl || data.url;
            if (!url || !/^https:\/\//i.test(url)) throw new Error('Checkout is unavailable.');
            intent.current = data.orderId ? { orderId: data.orderId } : { sessionId: data.sessionId };
            if (!intent.current.orderId && !intent.current.sessionId) throw new Error('Checkout reference is missing.');
            checkoutUrl.current = url;
            try { sessionStorage.setItem(storageKey, JSON.stringify({ payload: intent.current, url, createdAt: Date.now() })); } catch {}
            trackRecharge('token_checkout_started', { placement, package_id: selected._id, token_quantity: selected.tokenAmount });
            setPending(true);
            popup.location.href = url;
        } catch (e) {
            popup.close();
            setError(e.response?.data?.message || e.message || 'Unable to start checkout.');
            trackRecharge('token_purchase_failed', { placement, package_id: selected._id });
        } finally { starting.current = false; setBusy(false); }
    };
    return createPortal(<div className="fixed inset-0 z-[1200] flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
        <section ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="recharge-title" className="relative max-h-[92dvh] w-full max-w-4xl overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-gradient-to-b from-white to-slate-50/80 p-5 text-slate-950 shadow-2xl outline-none sm:p-7 dark:border-slate-700 dark:from-slate-900 dark:to-slate-950 dark:text-white">
            <button aria-label="Close token recharge" className="absolute right-3 top-3 rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-800" onClick={close}><X className="h-5 w-5" /></button>
            <div className="flex items-center justify-center gap-2 px-7 sm:gap-3 sm:px-10"><TokenCoins stacks={2} className="h-12 w-14 shrink-0" /><h2 id="recharge-title" className="min-w-0 text-center text-xl font-bold leading-tight tracking-tight sm:text-2xl">{receipt ? 'Tokens added successfully!' : 'Buy Upload Tokens'}</h2></div>
            <p className="mx-auto mt-2 max-w-xl px-2 text-center text-sm leading-relaxed text-slate-600 dark:text-slate-300">{receipt ? 'Your payment has been verified by OpenBeam.' : 'Get more upload capacity whenever you need it. No subscription required.'}</p>
            {error && <p role="alert" className="my-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{error}</p>}
            {!user ? <Button className="mt-5" onClick={() => { close(); openAuth('login', 'Sign in so your purchased tokens can be added to your account.'); }}>Sign in to buy tokens</Button> : receipt ? <div className="mx-auto mt-7 max-w-lg space-y-5 text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 ring-8 ring-emerald-50 dark:bg-emerald-950 dark:ring-emerald-950/40"><CheckCircle2 className="h-12 w-12 text-emerald-600" /></div><p className="text-sm text-slate-600 dark:text-slate-300">{receipt.tokenAmount} upload tokens have been added to your account.</p>
                <div className="flex items-center justify-center gap-4 rounded-2xl border border-emerald-100 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/40"><TokenCoins stacks={2} className="h-14 w-16" /><div className="text-left"><p className="text-xs text-slate-600 dark:text-slate-300">Your new token balance</p><p className="text-2xl font-extrabold">{user.tokenBalance ?? 'Refreshing…'} <span className="text-base font-semibold">tokens</span></p></div></div>
                <p className="break-all text-sm">Transaction reference: {receipt.transactionId}</p>
                {Number.isFinite(receipt.value) && <p>Paid: {money(receipt.value, receipt.currency)}</p>}
                <Button fullWidth className="bg-gradient-to-b from-blue-500 to-blue-700 shadow-sm" onClick={close} rightIcon={<ArrowRight className="h-4 w-4" />}>Continue Uploading</Button>
                <button className="mx-auto block py-1 text-sm underline" onClick={() => { try { checkoutWindow.current?.focus(); } catch {} }}>View Transaction</button>
            </div> : <>
                <div className="my-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-white/80 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/60"><p className="text-sm text-slate-500 dark:text-slate-400">Your Upload Tokens</p><p className="text-sm font-bold">{balance == null ? 'Loading…' : `${balance} available`}</p>
                    {shortfall > 0 && <div className="w-full basis-full border-t border-slate-200 pt-3 text-sm leading-relaxed dark:border-slate-700"><strong>Tokens Required</strong><p>Not enough upload tokens. Required: {request.requiredTokens} · Current balance: {request.tokenBalance} · Shortfall: {shortfall}</p></div>}
                </div>
                {!options && !error && <p role="status">Loading available packages…</p>}
                {!options && error && <Button variant="outline" onClick={load}>Retry loading packages</Button>}
                {options && options.packages.length === 0 && <p>No token packages are available right now. Please check the pricing page or try again later.</p>}
                {options && <div role="group" aria-label="Token packages" className="grid grid-cols-2 items-stretch gap-x-3 gap-y-6 pt-3 sm:grid-cols-4 sm:gap-x-4">{options.packages.map((pack, index) => <button key={pack._id} disabled={pending || busy} aria-pressed={selected?._id === pack._id} onClick={() => { if (selected?._id !== pack._id) requestKey.current = null; setSelected(pack); trackRecharge('token_package_selected', { placement, package_id: pack._id, token_quantity: pack.tokenAmount, value: pack.value, currency: pack.currency }); }} className={`relative flex min-h-[230px] min-w-0 flex-col items-center rounded-xl border px-3 pb-4 pt-5 text-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:opacity-60 ${selected?._id === pack._id ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600 dark:bg-blue-950/40' : 'border-slate-200 bg-white hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900'}`}>
                    {pack.popular && <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-blue-600 px-3 py-1 text-[10px] font-bold text-white shadow-sm">Most Popular</span>}
                    <TokenCoins stacks={index < 2 ? 1 : index === 2 ? 2 : 3} className="mb-2 h-14 w-20" />
                    <p className="text-sm font-bold">{pack.tokenAmount} tokens</p><p className="mt-1 max-w-full break-words text-lg font-extrabold tabular-nums tracking-tight sm:text-xl">{money(pack.value, pack.currency)}</p><p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{money(pack.value / pack.tokenAmount, pack.currency)} per token</p>
                    <div className="mt-3 mb-3 min-h-[22px]">{recommendPackage(options.packages, shortfall)?._id === pack._id && shortfall > 0 ? <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-900 dark:text-blue-200">Recommended</span> : bestValue?._id === pack._id && <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-semibold text-white">Best Value</span>}</div>
                    <span aria-hidden="true" className={`mt-auto flex h-4 w-4 items-center justify-center rounded-full border ${selected?._id === pack._id ? 'border-blue-600' : 'border-slate-400'}`}>{selected?._id === pack._id && <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />}</span>
                </button>)}</div>}
                {options?.packages.length > 0 && shortfall > 0 && !recommendPackage(options.packages, shortfall) && <p className="mt-3 text-sm text-amber-700">No single package covers this upload. Purchase additional packs after each confirmed payment, or compare Workspace plans.</p>}
                <div className="my-4 rounded-xl bg-blue-50 p-4 dark:bg-blue-950/40"><h3 className="flex items-center gap-2 text-xs font-bold"><Info className="h-4 w-4 text-blue-600" aria-hidden="true" />What can you do with tokens?</h3><ul className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-3 dark:text-slate-300">{['Upload files and folders', 'Use eligible premium upload settings', 'Recharge without a subscription'].map(text => <li key={text} className="flex items-start gap-2"><Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />{text}</li>)}</ul></div>
                <WorkspaceUpgradeBanner context={placement} />
                <p className="mt-4 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">Package prices come from the payment provider. Applicable taxes or currency adjustments are confirmed at checkout before payment. Keep this upload tab open: refreshing or closing it may require selecting your files again.</p>
                <footer className="mt-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-700 dark:bg-slate-900">
                    {pending ? <div className="space-y-4">
                        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300" role="status">Closed or canceled the payment window? Reopen your checkout or choose a package again. If you already paid, check payment status first.</p>
                        <div className="grid grid-cols-1 gap-3 sm:flex sm:flex-wrap">
                            <Button className="min-h-11 justify-center px-5 py-3" disabled={busy} onClick={verify}>{busy ? 'Verifying…' : 'Check payment status'}</Button>
                            {checkoutUrl.current && <Button className="min-h-11 justify-center px-5 py-3" variant="outline" disabled={busy} onClick={reopenCheckout}>Reopen checkout</Button>}
                            <Button className="min-h-11 justify-center px-5 py-3" variant="outline" disabled={busy} onClick={restartCheckout}>Choose package again</Button>
                        </div>
                    </div> : <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 space-y-2">
                            <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm font-medium text-slate-600 dark:text-slate-300">
                                {selected ? <>Package total <strong className="text-2xl font-bold tabular-nums tracking-tight text-slate-950 dark:text-white">{money(selected.value, selected.currency)}</strong></> : 'Select a package'}
                            </p>
                            <p className="flex items-center gap-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400"><ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />Secure checkout in a separate window</p>
                        </div>
                        <Button className="min-h-11 w-full shrink-0 justify-center bg-gradient-to-b from-blue-500 to-blue-700 px-6 py-3 shadow-sm hover:from-blue-600 hover:to-blue-800 sm:w-auto" rightIcon={<ArrowRight className="h-4 w-4" />} disabled={!selected || busy} onClick={checkout}>{busy ? 'Opening checkout…' : 'Continue to Checkout'}</Button>
                    </div>}
                </footer>
            </>}
        </section>
    </div>, document.body);
}
