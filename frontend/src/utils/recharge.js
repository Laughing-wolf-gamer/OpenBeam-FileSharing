export function recommendPackage(packages, missing) {
    return [...packages].filter(p => Number(p.tokenAmount) >= missing).sort((a, b) => a.tokenAmount - b.tokenAmount)[0] || null;
}
export function money(value, currency) {
    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 4 }).format(value); }
    catch { return `${value} ${currency || ''}`; }
}
export function safeReturnPath(path) {
    return typeof path === 'string' && /^\/(upload|folder-upload|dashboard|profile|workspace)(\/|\?|$)/.test(path) ? path : '/upload';
}
export function openRecharge(placement = 'balance') {
    window.dispatchEvent(new CustomEvent('tokens:recharge', { detail: { placement } }));
}
