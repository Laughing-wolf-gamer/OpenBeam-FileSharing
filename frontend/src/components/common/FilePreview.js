import { LazyLoadImage } from "react-lazy-load-image-component";
import 'react-lazy-load-image-component/src/effects/blur.css';

const getFileExtension = (filename = "") => {
	return filename.split(".").pop()?.toLowerCase() || "";
};

const isImageFile = (ext) => ["jpg", "jpeg", "png", "gif", "webp", "bmp", "svg"].includes(ext);
const isVideoFile = (ext) => ["mp4", "webm", "mov", "mkv", "avi"].includes(ext);
const isAudioFile = (ext) => ["mp3", "wav", "ogg", "aac", "flac"].includes(ext);

const FilePreview = ({
	file,
	getFileIcon,
	className = "",
	size = "large",
}) => {
	const ext = getFileExtension(file.filename);
	if (isImageFile(ext)) {
		return (
			<LazyLoadImage
				src={file.fileUrl}
				alt={file.filename}
				effect="blur"
				draggable={false}
    			onContextMenu={(e) => e.preventDefault()}
				className={`object-cover ${className}`}
			/>
		);
	}
	if (isVideoFile(ext)) {
		return (
			<video
				preload="metadata"
				loading="lazy"
				controlsList="nodownload"
				disablePictureInPicture
				onContextMenu={(e) => e.preventDefault()}
				className={`object-cover ${className}`}
			>
				<source src={file.fileUrl} />
			</video>
		);
	}
	if (isAudioFile(ext)) {
		return (
			<div className="flex items-center justify-center w-full h-full bg-gray-100 dark:bg-gray-800">
				<audio controls preload="none" onContextMenu={(e) => e.preventDefault()} className="w-full">
					<source src={file.fileUrl} />
				</audio>
			</div>
		);
	}
	const Icon = getFileIcon(ext);

	return (
		<div className="flex items-center justify-center w-full h-full bg-gray-100 dark:bg-gray-800">
			<Icon className="h-12 w-12 text-gray-400" />
		</div>
	);
};
export default FilePreview;