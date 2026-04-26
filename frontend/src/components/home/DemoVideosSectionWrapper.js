import { lazy, Suspense } from "react";
import { motion } from "framer-motion";
import AutoScrollContainer from "../ui/AutoScrollContainer";
const DemoVideoSection = lazy(() => import("./DemoVideoSection"));

const DemoVideosSectionWrapper = ({ howDemoVideos, scrollRef }) => {
	if (!howDemoVideos?.enable) return null;
	return (
		<section className="py-12 sm:py-16 bg-white dark:bg-gray-800">
			<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
				<motion.div className="text-center mb-8" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} viewport={{ once: true }}>
					<h2 className="text-2xl sm:3xl font-extrabold text-gray-900 dark:text-white">
						{howDemoVideos.title}
					</h2>
					<p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
						{howDemoVideos.description}
					</p>
				</motion.div>
				<AutoScrollContainer>
					<div
						ref={scrollRef}
						className="flex flex-nowrap gap-6 py-2 cursor-grab scrollbar-thin scrollbar-thumb-gray-400/80 scrollbar-track-gray-200/80"
						style={{ WebkitOverflowScrolling: 'touch' }}
					>
						{howDemoVideos.demoVideos.map((video, index) => (
							<motion.div
								key={index}
								className="min-w-[320px] ml-2 max-w-xs flex-shrink-0"
								variants={{
									hidden: { opacity: 0, y: 40, scale: 0.95 },
									show: { opacity: 1, y: 0, scale: 1 }
								}}
								transition={{ duration: 0.5 }}
							>
									<Suspense fallback={
										<div className="flex gap-6">
											{Array.from({ length: 3 }).map((_, i) => (
												<div
													key={i}
													className="min-w-[320px] max-w-xs h-48 bg-gray-200 dark:bg-gray-700 rounded-xl animate-pulse"
												/>
											))}
										</div>
									}>
										<DemoVideoSection video={video} />
									</Suspense>
								</motion.div>
							))}
					</div>
				</AutoScrollContainer>
			</div>
		</section>
	);
};
export default DemoVideosSectionWrapper;