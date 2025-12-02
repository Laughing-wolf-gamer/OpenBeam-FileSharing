import React from "react";
import { LazyLoadImage } from "react-lazy-load-image-component";
import { Button } from "../ui/Button";
import PromoBanner from "./PromoBanner";

const NotFoundSection = ({ navigate }) => (
	<div className="flex flex-col items-center w-full">
		<div className="text-center max-w-md">
		<LazyLoadImage src="/not-found-illustration.svg" alt="Not Found" className="w-48 mx-auto mb-6" effect='blur' />
		<h2 className="text-2xl font-bold text-gray-900 dark:text-white">Files Not Found</h2>
		<p className="mt-2 text-gray-600 dark:text-gray-400">
			This link may have expired or been removed.
		</p>
		<Button className="mt-6" onClick={() => navigate('/upload')}>Upload New Files</Button>
		</div>
		<div className="w-full mt-4">
			<PromoBanner />
		</div>
	</div>
);

export default NotFoundSection;