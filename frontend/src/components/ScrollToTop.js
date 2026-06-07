import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { isBrowser } from '../utils/browser';

const ScrollToTop = () => {
	const { pathname } = useLocation();

	useEffect(() => {
		if(isBrowser) {
			window.scrollTo({
				top: 0,
				behavior: 'smooth' // or 'auto' if you want instant scroll
			});
		}
	}, [pathname]);

	return null;
};

export default ScrollToTop;
