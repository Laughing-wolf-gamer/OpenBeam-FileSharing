import { ArrowUpRight, FolderOpen, LifeBuoy, RefreshCw, Send, ShieldCheck, UploadCloud } from 'lucide-react';
import guide from '../../content/homeSharingGuide.json';

const icons = [UploadCloud, FolderOpen, RefreshCw, ShieldCheck, Send, LifeBuoy];

export default function SharingGuide() {
    return (
        <section aria-labelledby="sharing-guide-title" className="relative z-10 border-y border-gray-200/70 bg-gray-50 py-12 dark:border-gray-800 dark:bg-gray-900 sm:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-2xl text-center">
                    <span className="inline-flex items-center gap-2 rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700 dark:border-primary-800 dark:bg-primary-950/40 dark:text-primary-300">
                        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary-500" />
                        The sharing guide
                    </span>
                    <h2 id="sharing-guide-title" className="mt-4 text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-3xl">{guide.title}</h2>
                    <p className="mt-4 text-base leading-7 text-gray-600 dark:text-gray-300">From choosing your files to the final handover, a few simple checks help every transfer go smoothly.</p>
                </div>
                <div className="mt-8 grid items-stretch gap-4 md:grid-cols-2 lg:mt-10 lg:gap-6 xl:grid-cols-3">
                    {guide.sections.map((section, index) => {
                        const Icon = icons[index] || LifeBuoy;
                        return (
                            <article key={section.title} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-6">
                                <div className="mb-5 flex items-center justify-between">
                                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-900/30 dark:text-primary-300">
                                        <Icon aria-hidden="true" className="h-5 w-5" />
                                    </span>
                                    <span aria-hidden="true" className="text-xs font-semibold tracking-widest text-gray-400 dark:text-gray-500">{String(index + 1).padStart(2, '0')}</span>
                                </div>
                                <h3 className="text-lg font-bold leading-7 text-gray-900 dark:text-white">{section.title}</h3>
                                <p className="mt-3 text-sm leading-7 text-gray-600 dark:text-gray-300">{section.description}</p>
                            </article>
                        );
                    })}
                </div>
                <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-2xl border border-gray-200 bg-white px-5 py-6 dark:border-gray-700 dark:bg-gray-800 sm:flex-row sm:items-center sm:px-6">
                    <div>
                        <p className="font-bold text-gray-900 dark:text-white">Ready to send your files?</p>
                        <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Choose a file or keep a whole folder together.</p>
                    </div>
                    <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                        <a href="/upload" className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500">Upload files <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></a>
                        <a href="/folder-upload" className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-800 transition-colors hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700">Share a folder <FolderOpen aria-hidden="true" className="h-4 w-4" /></a>
                    </div>
                </div>
            </div>
        </section>
    );
}
