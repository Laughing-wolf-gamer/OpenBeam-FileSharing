import { Upload } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../ui/Button";



const CTASection = ({ HeroContent }) => (
	<section className="bg-primary-700 dark:bg-primary-900">
		<div className="max-w-7xl mx-auto py-8 px-2 sm:px-4 lg:py-12 lg:px-8 flex flex-col lg:flex-row lg:items-center lg:justify-between">
			<h2 className="font-extrabold tracking-tight text-white text-lg sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl leading-snug mb-6 lg:mb-0">
				<span className="block">Ready to Share Files Faster?</span>
				<span className="block text-primary-300 text-base sm:text-lg md:text-xl">
					Upload your first file today and experience a simple, secure way to send data online.
				</span>
			</h2>
			<div className="flex flex-col gap-3 sm:flex-row">
				<div className="inline-flex rounded-md shadow">
					<Link to={HeroContent?.ctaLink || "/upload"}>
						<Button
							size="lg"
							className="bg-white text-primary-700 hover:bg-gray-100 w-full sm:w-auto hover:scale-105 transition-transform duration-300 text-base sm:text-lg md:text-xl"
							leftIcon={<Upload size={20} />}
						>
							{HeroContent?.ctaText}
						</Button>
					</Link>
				</div>
				<div className="rounded-md shadow">
					<Link to="/signup">
						<Button
							variant="outline"
							size="lg"
							className="border-white text-white flex flex-col items-center text-center hover:bg-primary-600 w-full sm:w-auto hover:scale-105 transition-transform duration-300 text-base sm:text-lg md:text-xl"
						>
							Create Your Free Account
						</Button>
					</Link>
				</div>
			</div>
		</div>
	</section>
);
export default CTASection;