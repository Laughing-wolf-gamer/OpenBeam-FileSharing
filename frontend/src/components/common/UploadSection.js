import UploadButtonWithProgress from '../layouts/UploadButtonWithProgress';
import FolderUploadButtonWithProgress from '../layouts/FolderUploadButtonWithProgress';

const UploadSection = ({
	uploadType = 'file',
	handleUpload,
	uploading,
	files,
	progresses,
	totalProgress,
	uploadButtonClassName = '',
	uploadingFolder,
	folderUploadProgress,
	disableUpload = false,
}) => {
	if (uploadType === 'file') {
		return (
			<UploadButtonWithProgress
				handleSubmit={handleUpload}
				uploading={uploading}
				files={files}
				progresses={progresses}
				totalProgress={totalProgress}
				className={uploadButtonClassName}
				disableUpload={disableUpload}
			/>
		);
	}
	if (uploadType === 'folder') {
		return (
			<FolderUploadButtonWithProgress
				handleSubmit={handleUpload}
				uploading={uploading}
				files={uploadingFolder}
				progresses={folderUploadProgress}
				totalProgress={folderUploadProgress}
				disableUpload={disableUpload}
			/>
		);
	}
	return null;
};

export default UploadSection;