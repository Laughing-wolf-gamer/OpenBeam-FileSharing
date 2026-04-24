import { FaCloudUploadAlt } from "react-icons/fa";
import { Button } from "../ui/Button";
import TotalProgressView from "./TotalProgressView";

export default function UploadButtonWithProgress({ 
	handleSubmit, 
	totalProgress, 
	uploading, 
	files, 
	className = "" ,
	disableUpload = false
}) {
    const filesCount = Array.isArray(files) ? files.length : 0;
    const pct = Math.max(0, Math.min(100, Number(totalProgress) || 0));
    return (
        <div className={`${className} relative`}>
            {pct > 0 && pct < 100 && (
				<div className="my-3">
					<TotalProgressView
						showLabel={true}
						className="bg-gray-200 dark:bg-gray-700 p-3 rounded-lg"
						value={pct} 
					/>
				</div>
            )}

            {pct >= 100 && (
				<div className="my-3">
					<TotalProgressView value={100}
						showLabel={true}
						className="bg-gray-200 dark:bg-gray-700 p-3 rounded-lg"
					/>
				</div>
            )}
			{pct === 0 && (
				<Button
					onClick={handleSubmit}
					type="submit"
					fullWidth
					size="lg"
					isLoading={uploading}
					disabled={filesCount <= 0 || uploading || disableUpload}
					leftIcon={<FaCloudUploadAlt className="h-5 w-5" />}
				>
					Upload & Generate Link
				</Button>
			)}
        </div>
    );
}
