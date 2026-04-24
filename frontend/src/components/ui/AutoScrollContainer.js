import { useEffect, useRef, useCallback } from "react";

const AutoScrollContainer = ({ children }) => {
	const scrollRef = useRef(null);
	const isPausedRef = useRef(false);
	const directionRef = useRef(1);
	const speed = 0.5;

	// Manual scroll handler
	const handleArrow = useCallback((dir) => {
		const container = scrollRef.current;
		if (!container) return;
		const scrollAmount = Math.max(container.clientWidth * 0.7, 120);
		container.scrollBy({ left: dir * scrollAmount, behavior: "smooth" });
	}, [scrollRef]);

	useEffect(() => {
		const container = scrollRef.current;
		if (!container) return;

		let animationFrame;

		const handleMouseEnter = () => { isPausedRef.current = true; };
		const handleMouseLeave = () => { isPausedRef.current = false; };

		container.addEventListener("mouseenter", handleMouseEnter);
		container.addEventListener("mouseleave", handleMouseLeave);

		const scroll = () => {
			if (!container) return;

			if (!isPausedRef.current) {
				container.scrollLeft += speed * directionRef.current;

				const maxScroll = container.scrollWidth - container.clientWidth;

				// Reverse direction at edges
				if (container.scrollLeft >= maxScroll) {
					directionRef.current = -1;
				} else if (container.scrollLeft <= 0) {
					directionRef.current = 1;
				}
			}

			animationFrame = requestAnimationFrame(scroll);
		};

		animationFrame = requestAnimationFrame(scroll);

		return () => {
			cancelAnimationFrame(animationFrame);
			container.removeEventListener("mouseenter", handleMouseEnter);
			container.removeEventListener("mouseleave", handleMouseLeave);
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
				<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
			</button>
			<div
				ref={scrollRef}
				className="flex overflow-x-auto hide-scrollbar"
				style={{ scrollBehavior: "smooth" }}
			>
				{children}
			</div>
			<button
				type="button"
				onClick={() => handleArrow(1)}
				className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 dark:bg-gray-900/60 rounded-full shadow p-1 hover:bg-primary-100 dark:hover:bg-primary-900/40 transition"
				aria-label="Scroll right"
			>
				<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
			</button>
		</div>
	);
};
export default AutoScrollContainer;