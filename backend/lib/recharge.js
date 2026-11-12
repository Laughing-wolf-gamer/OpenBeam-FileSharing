export function minorToMajor(value, currency) {
    const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
    return Number(value) / (10 ** digits);
}

export function receiptDetails(order) {
    const paid = order.meta?.paidPayload?.data || order.meta?.paidPayload || {};
    const currency = paid.currency || order.currency;
    const value = Number.isFinite(paid.total_amount) ? minorToMajor(paid.total_amount, currency) : undefined;
    return { transactionId: order.orderId, tokenAmount: order.tokenAmount, value, currency, planId: String(order.planId), kind: order.meta?.purchaseKind || 'tokens' };
}
