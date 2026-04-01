import { useEffect, useRef } from "react";

const AutoScrollContainer = ({ children }) => {
	const scrollRef = useRef(null);

	useEffect(() => {
		const container = scrollRef.current;
		if (!container) return;

		let animationFrame;
		let direction = 1; // 1 = right, -1 = left
		const speed = 0.5;

		let isPaused = false;

		const handleMouseEnter = () => (isPaused = true);
		const handleMouseLeave = () => (isPaused = false);

		container.addEventListener("mouseenter", handleMouseEnter);
		container.addEventListener("mouseleave", handleMouseLeave);

		const scroll = () => {
			if (!container) return;

			if (!isPaused) {
			container.scrollLeft += speed * direction;

			const maxScroll = container.scrollWidth - container.clientWidth;

			// ✅ Reverse direction at edges
			if (container.scrollLeft >= maxScroll) {
				direction = -1;
			} else if (container.scrollLeft <= 0) {
				direction = 1;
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
		<div
			ref={scrollRef}
			className="flex overflow-x-auto hide-scrollbar"
		>
			{children}
		</div>
	);
};
export default AutoScrollContainer;