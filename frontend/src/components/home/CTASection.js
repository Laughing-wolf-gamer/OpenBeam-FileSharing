import { Upload } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../ui/Button";

const CTASection = ({ HeroContent }) => {
	return (
		<section
			className="bg-primary-700 dark:bg-primary-900"
			aria-labelledby="cta-heading"
		>
			<div className="max-w-7xl mx-auto py-8 px-2 sm:px-4 lg:py-12 lg:px-8 flex flex-col lg:flex-row lg:items-center lg:justify-between">
				<h2
					id="cta-heading"
					className="font-extrabold gap-5 tracking-tight text-white text-lg sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl leading-snug mb-6 lg:mb-0"
				>
					<span className="block">
						{HeroContent?.headline ||
							"Ready to Share Files Faster?"}
					</span>

					<span className="block text-primary-300 text-base sm:text-lg md:text-xl">
						{HeroContent?.subheadline ||
							"Upload your first file today and experience a simple, secure way to send data online."}
					</span>
				</h2>
				<div className="flex flex-col gap-3 sm:flex-row">
					<Link
						to={HeroContent?.ctaLink || "/upload"}
						aria-label="Upload files securely"
						title="Upload files instantly"
					>
						<Button
							type="button"
							size="lg"
							className="
								bg-white text-primary-700
								hover:bg-gray-100
								w-full sm:w-auto
								hover:scale-105
								active:scale-95
								transform-gpu
								will-change-transform
								transition-transform duration-300
								text-base sm:text-lg md:text-xl
							"
							leftIcon={<Upload size={20} />}
						>
							{HeroContent?.ctaText || "Upload Files"}
						</Button>
					</Link>

					<Link
						to="/live-share"
						aria-label="Try live sharing for real-time collaboration"
						title="Try live sharing for real-time collaboration"
					>
						<Button
							type="button"
							variant="outline"
							size="lg"
							className="
								border-white text-white
								hover:bg-white hover:text-primary-700
								w-full sm:w-auto
								hover:scale-105
								active:scale-95
								transform-gpu
								will-change-transform
								transition-transform duration-300
								text-base sm:text-lg md:text-xl
							"
						>
							Try Live Sharing
						</Button>
					</Link>

				</div>
			</div>
		</section>
	);
};

export default CTASection;