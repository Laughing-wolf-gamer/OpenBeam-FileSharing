import { lazy, Suspense } from "react";
const TestimonialCard = lazy(() => import("./TestimonialCard"));


const TestimonialsSection = ({ testimonials }) => {
	if (!testimonials.length) return null;
	return (
		<section className="py-12 sm:py-16 bg-white dark:bg-gray-800 overflow-hidden">
			<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
				<div className="text-center">
					<h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
						Trusted by Many Users Worldwide
					</h2>
					<p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
						People choose OpenBeam because it saves time and makes file sharing simple. From students to professionals, our users depend on us for secure and reliable transfers.
					</p>
				</div>
				<div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
					<Suspense fallback={<div>Loading testimonials...</div>}>
						{testimonials.map((testimonial, index) => (
							<TestimonialCard key={index} testimonial={testimonial} index={index} />
						))}
					</Suspense>
				</div>
			</div>
		</section>
	);
};
export default TestimonialsSection;