import { lazy } from "react";
const NewsletterSignup = lazy(() => import("../common/NewsletterSignup"));


const NewsletterSection = ({ subscribeToNewsletter }) => (
	<section className="py-12 sm:py-16 bg-white dark:bg-gray-800">
		<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
			<div className="text-center mb-8">
				<h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-white">
					Get Updates and Helpful Tips
				</h2>
				<p className="mt-4 max-w-2xl text-sm sm:text-base md:text-lg text-gray-600 dark:text-gray-300 mx-auto">
					Subscribe to receive useful articles, feature announcements, and practical advice about file management and online security. We respect your privacy and never send spam.
				</p>
			</div>
			<div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
				<NewsletterSignup
					variant="card"
					size="lg"
					centered
					onSubscribe={subscribeToNewsletter}
					title="Subscribe to our Newsletter"
					description="Get product updates, tips, and occasional promos. No spam, unsubscribe anytime."
				/>
			</div>
		</div>
	</section>
);
export default NewsletterSection;