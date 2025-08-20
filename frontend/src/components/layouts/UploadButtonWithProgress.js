import { Upload } from "lucide-react";
import { ProgressBar } from "../ui/ProgressBar";
import { Button } from "../ui/Button";

export default function UploadButtonWithProgress({ handleSubmit, uploading, files, progresses,className="mt-12" }) {
	return (
		<div className={`${className} relative gap-4`}>
			<Button
				onClick={handleSubmit}
				type="submit"
				fullWidth
				size="lg"
				isLoading={uploading}
				disabled={files.length === 0 || uploading}
				leftIcon={<Upload className="h-5 w-5" />}
			>
				Upload & Generate Link {progresses() > 0 && `(${progresses()}%)`}
			</Button>
			{progresses() > 0 && progresses() < 100 && <ProgressBar value={progresses()} />}
		</div>
	);
}
