import { motion } from 'framer-motion';
import { Star, Quote } from 'lucide-react';
import { memo } from 'react';
import { getInitials } from '../../config';

const TestimonialCard = memo(({ testimonial, index }) => (
	<motion.div
		whileHover={{ y: -6, scale: 1.02 }}
		initial={{ opacity: 0, y: 20 }}
		animate={{ opacity: 1, y: 0 }}
		transition={{ duration: 0.5, delay: index * 0.1 }}
		className="relative group bg-white dark:bg-gray-900 rounded-2xl shadow-sm hover:shadow-lg border border-gray-200 dark:border-gray-800 p-6 transition-all duration-300"
	>
		{/* Quotation Mark Icon */}
		<Quote
			className="absolute top-5 right-5 text-gray-300 dark:text-gray-700 opacity-50 group-hover:opacity-80 transition-opacity duration-300"
			size={22}
		/>

		{/* Header */}
		<div className="flex items-center mb-5">
			<div className="h-12 w-12 rounded-full bg-gradient-to-r from-purple-500 to-indigo-600 flex items-center justify-center text-white font-semibold shadow-md">
				{getInitials(testimonial.name)}
			</div>
			<div className="ml-4 flex flex-col">
				<h4 className="text-lg font-semibold text-gray-900 dark:text-white leading-tight">
					{testimonial.name}
				</h4>
				<p className="text-sm text-gray-600 dark:text-gray-400">
					{testimonial.role && <>{testimonial.role}</>}
					{testimonial.company && <> • {testimonial.company}</>}
				</p>
			</div>
		</div>

		{/* Testimonial Text */}
		<p className="text-gray-700 dark:text-gray-300 text-base leading-relaxed">
			“{testimonial.content}”
		</p>

		{/* Rating */}
		<div className="mt-5 flex items-center space-x-1">
			{[...Array(5)].map((_, i) => (
				<Star
					key={i}
					size={18}
					className={
						i < testimonial.rating
							? 'text-yellow-400 fill-yellow-400'
							: 'text-gray-300 dark:text-gray-600'
					}
				/>
			))}
		</div>
	</motion.div>
));

export default TestimonialCard;
