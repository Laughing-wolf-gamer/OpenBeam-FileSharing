import React, { useEffect, useMemo } from 'react';
import { Megaphone, X, ChevronDown } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchLatestUpdate, selectLatestUpdate } from '../../store-slice/update-slice';
import { isBrowser } from '../../utils/browser';
import logger from '../../utils/logger.utils';

const STORAGE_KEY = 'openbeam:lastSeenReleaseId';

export default function WhatsNewBanner() {
	const [dismissed, setDismissed] = React.useState(false);
	const [expanded, setExpanded] = React.useState(false);
	const dispatch = useDispatch();
	const latest = useSelector(selectLatestUpdate);

	useEffect(() => {
		// Fetch latest update on mount
		dispatch(fetchLatestUpdate());
	}, [dispatch]);
	const first = useMemo(()=>{
		return isBrowser && latest;
	},[latest])

	logger.debug('Latest update:', latest);

	const hasHighlights = useMemo(() => latest && Array.isArray(latest?.highlights) && latest.highlights.length > 0, [latest]);
	const badgeLabel = useMemo(()=> latest && latest?.badge ? latest.badge : 'Update',[latest]);
	if (!latest) return null;

	const lastSeenId = isBrowser
		? window.sessionStorage.getItem(STORAGE_KEY)
		: null;

	const isNew = lastSeenId !== latest._id;

	if (!isNew || dismissed) return null;

	const handleDismiss = () => {
		try {
			if (isBrowser) {
				window.sessionStorage.setItem(STORAGE_KEY, latest._id);
			}
		} catch {
			// ignore storage errors
			logger.error('Failed to save last seen release ID to sessionStorage');
		}
		setDismissed(true);
	};

	const handleCTA = () => {
		if (!latest.ctaHref || !isBrowser) return;
		if (latest.ctaHref.startsWith('http')) {
			window.open(latest.ctaHref, '_blank');
		} else {
			window.location.href = latest.ctaHref;
		}
	};


	return (
		<div className="w-full bg-indigo-600 text-white text-xs sm:text-sm z-20">
			<div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 flex flex-col gap-1">
				<div className="flex items-start sm:items-center gap-2">
					<Megaphone className="h-4 w-4 flex-shrink-0 mt-0.5 sm:mt-0" />
					<div className="flex-1 min-w-0">
						<div className="flex items-center flex-wrap gap-2">
							<span className="inline-flex items-center rounded-full bg-indigo-500/80 px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase">
								{badgeLabel}
							</span>
							<span className="font-semibold truncate">
								What's new in {latest.version}
							</span>
						</div>
						<div className="text-indigo-100 truncate">
							{latest.title}
						</div>
					</div>
					<div className="flex items-center gap-1 ml-2">
						{first?.ctaHref && (
							<button
								type="button"
								onClick={handleCTA}
								className="hidden sm:inline-flex items-center px-2 py-1 rounded-md bg-white text-indigo-700 text-[11px] font-semibold hover:bg-indigo-50"
							>
								{latest.ctaLabel || 'Learn more'}
							</button>
						)}
						{hasHighlights && (
							<button
								type="button"
								onClick={() => setExpanded((e) => !e)}
								className="inline-flex items-center px-1.5 py-1 rounded-md bg-indigo-500/70 text-[11px] hover:bg-indigo-500"
							>
								<span className="mr-0.5 hidden sm:inline">Details</span>
								<ChevronDown
									className={`h-3 w-3 transition-transform ${expanded ? 'rotate-180' : ''}`}
								/>
							</button>
						)}
						<button
							type="button"
							onClick={handleDismiss}
							className="p-1 rounded hover:bg-indigo-500/60 focus:outline-none focus:ring-1 focus:ring-white"
							aria-label="Dismiss what's new banner"
						>
							<X className="h-3 w-3" />
						</button>
					</div>
				</div>
				{expanded && hasHighlights && (
					<ul className="mt-1 pl-6 list-disc text-[11px] text-indigo-100 space-y-0.5">
						{latest.highlights.map((item) => (
							<li key={item}>{item}</li>
						))}
					</ul>
				)}
			</div>
		</div>
	);
}
