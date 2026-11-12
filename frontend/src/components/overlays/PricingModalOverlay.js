import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import TokenRechargeModal from './TokenRechargeModal';
import TokenConversionPrompts from '../layouts/TokenConversionPrompts';
import { trackRecharge } from '../../utils/analytics';

export const PricingModalOverlayContext = React.createContext({ open: () => {}, close: () => {} });
export const PricingModalOverlayProvider = ({ children }) => {
    const { user } = useAuth();
    const [request, setRequest] = useState(null);
    const close = useCallback(() => setRequest(null), []);
    const open = useCallback((payload = {}) => {
        const count = value => {
            if (!['number', 'string'].includes(typeof value) || String(value).trim() === '') return null;
            const n = Number(value);
            return Number.isFinite(n) && n >= 0 ? n : null;
        };
        const requiredTokens = count(payload.requiredTokens);
        const tokenBalance = count(payload.tokenBalance ?? user?.tokenBalance);
        if (requiredTokens === null || tokenBalance === null || tokenBalance >= requiredTokens) return;
        if (user && !user.emailVerifiedAt && tokenBalance === 0) {
            window.dispatchEvent(new CustomEvent('email-verification:recommend'));
            return;
        }
        setRequest({ ...payload, requiredTokens, tokenBalance, placement: 'upload-shortfall' });
    }, [user]);
    useEffect(() => {
        const onShortfall = e => open(e.detail || {});
        const onRecharge = e => {
            const placement = e.detail?.placement || 'balance';
            trackRecharge('token_recharge_clicked', { placement });
            setRequest({ placement });
        };
        window.addEventListener('pricing:open-modal', onShortfall);
        window.addEventListener('tokens:recharge', onRecharge);
        return () => { window.removeEventListener('pricing:open-modal', onShortfall); window.removeEventListener('tokens:recharge', onRecharge); };
    }, [open]);
    return <PricingModalOverlayContext.Provider value={{ open, close }}>{children}<TokenConversionPrompts />{request && <TokenRechargeModal request={request} close={close} />}</PricingModalOverlayContext.Provider>;
};
export const usePricingModalOverlay = () => React.useContext(PricingModalOverlayContext);
