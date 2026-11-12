import User from '../models/user.model.js';

// The credit and its reference are committed in the same user-document update.
// Webhook and manual verification can safely race or retry after a failure.
export async function grantPaymentTokens(userId, amount, reference) {
    const tokens = Number(amount);
    if (!Number.isFinite(tokens) || tokens <= 0 || !reference) return;
    const result = await User.updateOne(
        { _id: userId, creditedPaymentReferences: { $ne: reference } },
        { $inc: { tokenBalance: tokens, tokensPurchased: tokens }, $addToSet: { creditedPaymentReferences: reference } }
    );
    if (!result.matchedCount && !await User.exists({ _id: userId })) throw new Error('Payment account not found');
}
