import { memo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/Card";
import { FaFolder, FaQrcode, FaShare } from "react-icons/fa";

const QuickNavButton = memo(({
	quickNavItems = [
		{
			title: "Folders",
			description: "Share your folders",
			icon: <FaFolder className="h-4 w-4 sm:h-5 sm:w-5" />,
			link: "/folder-upload",
			bgColor: "bg-primary-100 text-primary-600 group-hover:bg-primary-600 group-hover:text-white"
		},
		{
			title: "Real-time Share",
			description: "Share in RealTime",
			icon: <FaShare className="h-4 w-4 sm:h-5 sm:w-5" />,
			link: "/live-share",
			bgColor: "bg-pink-100 text-blue-600 group-hover:bg-green-600 group-hover:text-white"
		},
		{
			title: "WebCam Share",
			description: "Share Files via webcam feed",
			icon: <FaQrcode className="h-4 w-4 sm:h-5 sm:w-5" />,
			link: "/?qr=true",
			bgColor: "bg-pink-100 text-blue-600 group-hover:bg-green-600 group-hover:text-white"
		}
	]
}) => {
	
	return (
		<div className="mt-6 sm:mt-8">
			<Card>
				<CardHeader>
					<CardTitle>Quick navigation</CardTitle>
				</CardHeader>

				<CardContent>
					<div className="flex md:flex-col flex-row justify-between items-center gap-3 sm:gap-4">
						{quickNavItems.map((item, index) => (
							<a
								key={index}
								href={item.link}
								target="_blank"
								rel="noopener noreferrer"
								className={`group w-full flex items-center gap-3 p-3 sm:p-4 rounded-xl border bg-white dark:bg-gray-800 hover:shadow-md transition ${item.bgColor}`}
							>
								<span className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg bg-primary-100 text-primary-600 group-hover:bg-primary-600 group-hover:text-white transition">
									{item.icon}
								</span>
								<div className="text-left">
									<p className="font-medium sm:font-semibold text-gray-900 dark:text-white">
										{item.title}
									</p>
									<p className="text-xs text-gray-500">
										{item.description}
									</p>
								</div>
							</a>
						))}
					</div>
				</CardContent>
			</Card>
		</div>
	);
});
export default QuickNavButton;