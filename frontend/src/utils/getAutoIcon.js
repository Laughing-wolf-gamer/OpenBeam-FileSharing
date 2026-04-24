import {
	File,
	FileText,
	FileImage,
	FileVideo,
	FileAudio,
	FileArchive,
	FileCode,
	FileSpreadsheet,
	FileJson,
	FileLock,
	FileCheck,
	Folder,
	Link,
	Cloud,
	Upload,
	Download,
} from "lucide-react";
export function getAutoIcon({
	name = "",
	type = "",
	mime = "",
}) {
	const ext = name.split(".").pop()?.toLowerCase();

	const map = {
		// Images
		jpg: FileImage,
		jpeg: FileImage,
		png: FileImage,
		gif: FileImage,
		webp: FileImage,
		svg: FileImage,

		// Video
		mp4: FileVideo,
		mov: FileVideo,
		mkv: FileVideo,
		webm: FileVideo,

		// Audio
		mp3: FileAudio,
		wav: FileAudio,
		ogg: FileAudio,
		m4a: FileAudio,

		// Documents
		pdf: FileText,
		doc: FileText,
		docx: FileText,
		txt: FileText,

		// Code
		js: FileCode,
		ts: FileCode,
		jsx: FileCode,
		tsx: FileCode,
		html: FileCode,
		css: FileCode,
		json: FileJson,

		// Spreadsheet
		xls: FileSpreadsheet,
		xlsx: FileSpreadsheet,
		csv: FileSpreadsheet,

		// Archive
		zip: FileArchive,
		rar: FileArchive,
		tar: FileArchive,
		gz: FileArchive,

		// Security
		key: FileLock,
		pem: FileLock,
	};

	// Folder detection
	if (type === "folder") return Folder;

	// Special types
	if (type === "link") return Link;
	if (type === "upload") return Upload;
	if (type === "download") return Download;
	if (type === "cloud") return Cloud;

	// MIME fallback
	if (mime.startsWith("image/")) return FileImage;
	if (mime.startsWith("video/")) return FileVideo;
	if (mime.startsWith("audio/")) return FileAudio;

	// Extension match
	if (map[ext]) return map[ext];

	// Default
	return File;
}