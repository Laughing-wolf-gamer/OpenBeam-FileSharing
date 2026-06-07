import logger from "./logger.utils";

const STORAGE_KEY = "openbeam:visited-pages:v1";

// In-memory cache (prevents repeated localStorage reads)
let cache = null;

const normalizePath = (path) => {
	if (!path || typeof path !== "string") return null;
	return path.split("?")[0].split("#")[0] || null;
};

const loadFromStorage = () => {
	try {
		if (typeof window === "undefined") return [];

		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (!raw) return [];

		const parsed = JSON.parse(raw);

		return Array.isArray(parsed)
			? parsed.filter((p) => typeof p === "string")
			: [];
	} catch (err) {
		logger.error("Error reading visited pages from localStorage", err);
		return [];
	}
};

const saveToStorage = (data) => {
	try {
		if (typeof window === "undefined") return;
		window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
	} catch (err) {
		logger.error("Error writing visited pages to localStorage", err);
	}
};

const getCache = () => {
	if (!cache) {
		cache = new Set(loadFromStorage());
	}
	return cache;
};

export const getVisitedPages = () => {
	return new Set(getCache());
};

export const markPageVisited = (path) => {
	const clean = normalizePath(path);
	if (!clean) return;

	const visited = getCache();

	// O(1) check instead of includes()
	if (visited.has(clean)) return;

	visited.add(clean);
	saveToStorage([...visited]);
};

export const hasVisitedPage = (path) => {
	const clean = normalizePath(path);
	if (!clean) return true;

	return getCache().has(clean);
};