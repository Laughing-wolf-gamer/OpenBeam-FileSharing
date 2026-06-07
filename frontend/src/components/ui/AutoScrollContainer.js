import { useEffect, useRef, useCallback } from "react";

const AUTO_SCROLL_INTERVAL = 30; // ~33 FPS
const AUTO_SCROLL_SPEED = 1;

const AutoScrollContainer = ({ children }) => {
	const scrollRef = useRef(null);
	const isPausedRef = useRef(false);
	const isVisibleRef = useRef(false);
	const intervalRef = useRef(null);

	const handleArrow = useCallback((dir) => {
		const container = scrollRef.current;
		if (!container) return;

		const scrollAmount = Math.max(container.clientWidth * 0.7, 120);

		container.scrollBy({
			left: dir * scrollAmount,
			behavior: "smooth"
		});
	}, []);

	useEffect(() => {
		const container = scrollRef.current;
		if (!container) return;

		const startScrolling = () => {
			if (intervalRef.current) return;

			intervalRef.current = setInterval(() => {
				if (
					!container ||
					isPausedRef.current ||
					!isVisibleRef.current
				)
					return;

				const maxScroll =
					container.scrollWidth - container.clientWidth;

				if (maxScroll <= 0) return;

				const nextPosition =
					container.scrollLeft + AUTO_SCROLL_SPEED;

				// Loop back instead of bouncing
				if (nextPosition >= maxScroll) {
					container.scrollTo({
						left: 0,
						behavior: "auto"
					});
				} else {
					container.scrollLeft = nextPosition;
				}
			}, AUTO_SCROLL_INTERVAL);
		};

		const stopScrolling = () => {
			if (intervalRef.current) {
				clearInterval(intervalRef.current);
				intervalRef.current = null;
			}
		};

		const handleMouseEnter = () => {
			isPausedRef.current = true;
		};

		const handleMouseLeave = () => {
			isPausedRef.current = false;
		};

		const observer = new IntersectionObserver(
			([entry]) => {
				isVisibleRef.current = entry.isIntersecting;

				if (entry.isIntersecting) {
					startScrolling();
				} else {
					stopScrolling();
				}
			},
			{
				threshold: 0.1
			}
		);

		observer.observe(container);

		container.addEventListener(
			"mouseenter",
			handleMouseEnter
		);
		container.addEventListener(
			"mouseleave",
			handleMouseLeave
		);

		return () => {
			stopScrolling();

			observer.disconnect();

			container.removeEventListener(
				"mouseenter",
				handleMouseEnter
			);

			container.removeEventListener(
				"mouseleave",
				handleMouseLeave
			);
		};
	}, []);

	return (
		<div className="relative w-full">
			<button
				type="button"
				onClick={() => handleArrow(-1)}
				className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 dark:bg-gray-900/60 rounded-full shadow p-1 hover:bg-primary-100 dark:hover:bg-primary-900/40 transition"
				aria-label="Scroll left"
			>
				<svg
					width="28"
					height="28"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
				>
					<polyline points="15 18 9 12 15 6" />
				</svg>
			</button>

			<div
				ref={scrollRef}
				className="flex overflow-x-auto hide-scrollbar"
				style={{
					scrollBehavior: "smooth"
				}}
			>
				{children}
			</div>

			<button
				type="button"
				onClick={() => handleArrow(1)}
				className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 dark:bg-gray-900/60 rounded-full shadow p-1 hover:bg-primary-100 dark:hover:bg-primary-900/40 transition"
				aria-label="Scroll right"
			>
				<svg
					width="28"
					height="28"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
				>
					<polyline points="9 18 15 12 9 6" />
				</svg>
			</button>
		</div>
	);
};

export default AutoScrollContainer;