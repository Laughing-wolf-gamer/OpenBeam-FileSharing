import logger from "./logger.utils";

const STORAGE_KEY = 'openbeam:visited-pages:v1';

const safeRead = () => {
	try {
		if (typeof window === 'undefined') return [];
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.filter((p) => typeof p === 'string') : [];
	} catch {
		logger.error('Error reading visited pages from localStorage');
		return [];
	}
};

const safeWrite = (paths) => {
	try {
		if (typeof window === 'undefined') return;
		window.localStorage.setItem(STORAGE_KEY, JSON.stringify(paths));
	} catch {
		logger.error('Error writing visited pages to localStorage');
	}
};

export const getVisitedPages = () => new Set(safeRead());

export const markPageVisited = (path) => {
	if (!path || typeof path !== 'string') return;
	const clean = path.split('?')[0].split('#')[0];
	if (!clean) return;
	const visited = safeRead();
	if (visited.includes(clean)) return;
	visited.push(clean);
	safeWrite(visited);
};

export const hasVisitedPage = (path) => {
	if (!path || typeof path !== 'string') return true;
	const clean = path.split('?')[0].split('#')[0];
	return getVisitedPages().has(clean);
};
