import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';

export default function UploadTutorialBanner() {
	return (
		<div className="mb-4">
			<Card>
				<CardHeader>
				<CardTitle>How to Upload & Resume Files</CardTitle>
				</CardHeader>
				<CardContent>
					<ol className="list-decimal pl-5 space-y-2 text-gray-700 dark:text-gray-200">
						<li>Select or drag files into the upload area.</li>
						<li>Click "Upload" to start uploading your files.</li>
						<li>
							If your upload is interrupted (e.g., you close the page), you can resume:
							<ul className="list-disc pl-5 mt-1">
								<li>Return to this page.</li>
								<li>Click the <b>Resume</b> button in the "Resume pending uploads" banner.</li>
								<li>Select the same file(s) from your device to continue uploading from where you left off.</li>
							</ul>
						</li>
						<li>Once complete, you’ll get a shareable link for your file(s).</li>
					</ol>
				</CardContent>
			</Card>
		</div>
	);
}