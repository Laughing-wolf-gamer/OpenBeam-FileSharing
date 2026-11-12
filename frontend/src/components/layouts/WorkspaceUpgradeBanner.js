import { useState } from 'react';
import { BriefcaseBusiness, ArrowRight, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { trackRecharge } from '../../utils/analytics';

export default function WorkspaceUpgradeBanner({ context = 'token-recharge', dismissible = true }) {
    const { user } = useAuth();
    const key = `ob:workspace-snooze:${user?._id || user?.id || 'guest'}`;
    const [hidden, setHidden] = useState(() => { try { return Number(localStorage.getItem(key)) > Date.now(); } catch { return false; } });
    if (hidden || user?.hasActiveSubscription) return null;
    return <aside className="relative flex flex-col gap-3 rounded-xl border border-violet-200 bg-gradient-to-r from-violet-50 via-white to-violet-50 p-4 pr-12 md:flex-row md:items-center md:justify-between dark:border-violet-800 dark:from-violet-950/50 dark:via-slate-900 dark:to-violet-950/50">
        {dismissible && <button type="button" aria-label="Snooze Workspace recommendation for 7 days" className="absolute right-2 top-2 p-2" onClick={() => { setHidden(true); try { localStorage.setItem(key, String(Date.now() + 7 * 86400000)); } catch {} }}><X className="h-4 w-4" /></button>}
        <div className="flex min-w-0 items-start gap-3"><BriefcaseBusiness className="h-7 w-7 shrink-0 text-violet-600 dark:text-violet-400" aria-hidden="true" /><div><h3 className="text-sm font-bold text-violet-950 dark:text-violet-200">Upload often? Explore OpenBeam Workspace.</h3><p className="mt-1 text-xs text-slate-600 dark:text-slate-300">Compare plans for your recurring file-sharing projects.</p></div></div>
        <button type="button" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-violet-500 to-violet-700 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:from-violet-600 hover:to-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 self-start md:self-center" onClick={() => { trackRecharge('workspace_upgrade_clicked', { placement: context }); window.open('/pricing', '_blank', 'noopener,noreferrer'); }}>Compare Plans <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></button>
    </aside>;
}
