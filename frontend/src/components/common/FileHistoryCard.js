import { formatBytes } from '../../utils/fileUtils';
import { Archive, ArrowUpRight, Clock3, Download, FileText, History, Image, Film, Music2, Trash2 } from 'lucide-react';

export function isUnavailableFile(file) {
    return Boolean(file.isArchived || file.status === 'deleted' || file.status === 'expired' || (file.expiresAt && new Date(file.expiresAt).getTime() <= Date.now()));
}
export default function FileHistoryCard({ file }) {
    const expired = file.status === 'expired' || (!file.isArchived && file.expiresAt && new Date(file.expiresAt).getTime() <= Date.now());
    const extension = file.filename?.includes('.') ? file.filename.split('.').pop().slice(0, 8).toUpperCase() : 'FILE';
    const FileIcon = /^(PNG|JPG|JPEG|GIF|WEBP|SVG|HEIC)$/.test(extension) ? Image : /^(MP4|MOV|WEBM|AVI)$/.test(extension) ? Film : /^(MP3|WAV|FLAC|M4A)$/.test(extension) ? Music2 : /^(ZIP|RAR|7Z|TAR)$/.test(extension) ? Archive : FileText;
    const StatusIcon = expired ? Clock3 : Trash2;
    const uploadedAt = file.uploadedAt || (!file.isArchived ? file.createdAt : null);
    const endedAt = expired ? file.expiresAt || file.deletedAt : file.deletedAt;
    const displayDate = value => value && Number.isFinite(new Date(value).getTime()) ? new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Not recorded';
    return <article className="group relative isolate h-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-900">
        <div aria-hidden="true" className={`absolute inset-x-0 top-0 -z-10 h-36 bg-gradient-to-br ${expired ? 'from-amber-100 via-orange-50 to-white dark:from-amber-950/70 dark:via-slate-900 dark:to-slate-900' : 'from-violet-100 via-fuchsia-50 to-white dark:from-violet-950/70 dark:via-slate-900 dark:to-slate-900'}`} />
        <div className="p-5">
            <div className="flex items-start justify-between gap-3">
                <div className="relative flex h-14 w-14 shrink-0 -rotate-6 items-center justify-center rounded-2xl border border-white bg-white/90 shadow-sm dark:border-slate-600 dark:bg-slate-800">
                    <FileIcon aria-hidden="true" className={`h-7 w-7 ${expired ? 'text-orange-500' : 'text-violet-500'}`} />
                    <span className="absolute -bottom-1 -right-1 rounded-full bg-slate-900 p-1 text-white ring-2 ring-white dark:bg-slate-600 dark:ring-slate-900"><StatusIcon aria-hidden="true" className="h-3 w-3" /></span>
                </div>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${expired ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300' : 'border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300'}`}><StatusIcon aria-hidden="true" className="h-3.5 w-3.5" />{expired ? 'Expired' : 'Deleted'}</span>
            </div>
            <div className="mt-5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400"><span>{extension}</span><span aria-hidden="true">/</span><span>File history</span></div>
            <h3 className="mt-1 break-words text-base font-semibold leading-snug text-slate-900 dark:text-white">{file.filename}</h3>
            <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">{expired ? 'Time’s up. The history stays.' : 'File gone. History saved.'}</p>
            <dl className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800"><dt className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400"><Archive className="h-3 w-3" aria-hidden="true" />File size</dt><dd className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">{file.size == null ? 'Not recorded' : formatBytes(Number(file.size))}</dd></div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800"><dt className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400"><Download className="h-3 w-3" aria-hidden="true" />Downloads</dt><dd className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">{file.downloadCount ?? 'Not recorded'}</dd></div>
            </dl>
            <dl className="mt-4 space-y-3 border-l border-slate-200 pl-4 text-xs dark:border-slate-700">
                <div className="relative"><span aria-hidden="true" className="absolute -left-[20px] top-1 h-2 w-2 rounded-full bg-slate-300 ring-4 ring-white dark:bg-slate-600 dark:ring-slate-900" /><dt className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200"><ArrowUpRight className="h-3 w-3" aria-hidden="true" />Uploaded</dt><dd className="mt-1 text-slate-500 dark:text-slate-400">{displayDate(uploadedAt)}</dd></div>
                <div className="relative"><span aria-hidden="true" className={`absolute -left-[20px] top-1 h-2 w-2 rounded-full ring-4 ring-white dark:ring-slate-900 ${expired ? 'bg-orange-400' : 'bg-violet-400'}`} /><dt className="font-medium text-slate-700 dark:text-slate-200">{expired ? 'Link expired' : 'File deleted'}</dt><dd className="mt-1 text-slate-500 dark:text-slate-400">{displayDate(endedAt)}</dd></div>
            </dl>
        </div>
        <div className="flex items-start gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-3 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400"><History className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span>History only. This file is no longer available to download or share.</span></div>
    </article>;
}
