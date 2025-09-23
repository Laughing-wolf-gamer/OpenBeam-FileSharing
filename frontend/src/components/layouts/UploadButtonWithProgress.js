import { Upload } from "lucide-react";
import { ProgressBar } from "../ui/ProgressBar";
import { Button } from "../ui/Button";
import logger from "../../utils/logger.utils";
import TotalProgressView from "./TotalProgressView";

export default function UploadButtonWithProgress({ handleSubmit, totalProgress, uploading, files, progresses, className = "" }) {
    logger.log('Render UploadButtonWithProgress - totalProgress:', totalProgress);
    const filesCount = Array.isArray(files) ? files.length : 0;
    const pct = Math.max(0, Math.min(100, Number(totalProgress) || 0));

    return (
        <div className={`${className} relative gap-4`}>
            <Button
                onClick={handleSubmit}
                type="submit"
                fullWidth
                size="lg"
                isLoading={uploading}
                disabled={filesCount === 0 || uploading}
                leftIcon={<Upload className="h-5 w-5" />}
            >
                Upload & Generate Link {pct > 0 && `(${pct}%)`}
            </Button>

            {/* Dedicated total progress view */}
            {pct > 0 && pct < 100 && (
                <div className="mt-3">
                    <TotalProgressView totalProgress={pct} filesCount={filesCount} />
                </div>
            )}

            {/* When complete show a thin success bar */}
            {pct >= 100 && (
                <div className="mt-3">
                    <TotalProgressView totalProgress={100} filesCount={filesCount} compact />
                </div>
            )}
        </div>
    );
}
