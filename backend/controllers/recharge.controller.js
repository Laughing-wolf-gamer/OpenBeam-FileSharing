import Payment from '../models/payment.model.js';
import User from '../models/user.model.js';
import { getRechargePrice as stripePrice } from './payment-controller/stripe.controller.js';
import { getRechargePrice as dodoPrice } from './payment-controller/dodo.controller.js';

let cached;
let inflight;
async function catalog() {
    if (cached && cached.expires > Date.now()) return cached.value;
    if (inflight) return inflight;
    inflight = (async () => {
        const plans = await Payment.find({ visible: { $ne: false }, priceType: 'one-time', tokenAmount: { $gt: 0 } }).sort({ order: 1 }).lean();
        const priceFor = process.env.PAYMENT_PROVIDER === 'stripe' ? stripePrice : dodoPrice;
        const packages = [];
        // Bound provider calls; cache public prices only, never user balances.
        for (const plan of plans) {
            try {
                const price = await priceFor(plan);
                if (price && price.value > 0) packages.push({ _id: String(plan._id), name: plan.name, tokenAmount: plan.tokenAmount, popular: plan.popular, ...price });
            } catch { /* Unavailable provider products cannot be purchased here. */ }
        }
        cached = { expires: Date.now() + 60000, value: packages };
        return packages;
    })();
    try { return await inflight; } finally { inflight = null; }
}

export async function rechargeOptions(req, res, next) {
    try {
        const [packages, user] = await Promise.all([catalog(), User.findById(req.user.id).select('tokenBalance totalUploads hasActiveSubscription').lean()]);
        if (!user) return res.status(401).json({ success: false, message: 'Please sign in again.' });
        const lowThreshold = Math.max(0, Number(process.env.LOW_TOKEN_THRESHOLD || 10));
        res.set('Cache-Control', 'no-store').json({ packages, balance: Number(user.tokenBalance ?? 0), lowThreshold, frequentUser: Number(user.totalUploads || 0) >= Math.max(1, Number(process.env.WORKSPACE_RECOMMEND_UPLOADS || 10)), hasSubscription: Boolean(user.hasActiveSubscription) });
    } catch (error) { next(error); }
}

export async function rechargeStatus(req, res, next) {
    try {
        const user = await User.findById(req.user.id).select('tokenBalance totalUploads hasActiveSubscription').lean();
        if (!user) return res.status(401).json({ success: false });
        const threshold = Number(process.env.LOW_TOKEN_THRESHOLD ?? 10);
        const frequent = Number(process.env.WORKSPACE_RECOMMEND_UPLOADS ?? 10);
        res.set('Cache-Control', 'no-store').json({ balance: Number(user.tokenBalance ?? 0), lowThreshold: Number.isFinite(threshold) ? Math.max(0, threshold) : 10, frequentUser: Number(user.totalUploads || 0) >= (Number.isFinite(frequent) ? Math.max(1, frequent) : 10) });
    } catch (error) { next(error); }
}
