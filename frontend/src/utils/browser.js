// utils/browser.js

export const isBrowser = typeof window !== "undefined";

export const getPathname = () => {
	return isBrowser ? window.location.pathname : "";
};

export const getOrigin = () => {
	return isBrowser ? window.location.origin : "http://localhost:1021";
};
export const getSearch = () => {
	return isBrowser ? window.location.search : "";
}
export const getHash = () => {
	return isBrowser ? window.location.hash : "";
}
// utils/browser.js
export const redirect = (url) => {
	if (typeof window !== "undefined") {
		window.location.href = url;
	}
};