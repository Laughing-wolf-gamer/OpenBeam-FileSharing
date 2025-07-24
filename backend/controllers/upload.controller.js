import path from 'path';
import File from '../models/File.model.js';
import fsExtra from 'fs-extra';
import { UPLOAD_DIR } from '../lib/multer.utils.js';
import User from '../models/user.model.js';
import archiver from 'archiver';
import { sendEmail } from '../lib/email.controller.js';
import bcrypt from 'bcryptjs';
import mime from 'mime-types';
import fs, { createReadStream } from 'fs';
import { promises as prm } from 'fs';
import { createDecipheriv } from 'crypto';
import { pipeline } from 'stream/promises';
import { v4 as uuidv4 } from 'uuid'; // install with: npm install uuid
import { fillTemplate, getExpiresTime, getSettings } from '../lib/other.utils.js';
const { ensureDir, writeFile, readdir, createWriteStream, readFile, remove } = fsExtra;
const ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_KEY, 'hex'); // Must be 32 bytes
const IV_LENGTH = 16;
/* Folder Uploading..... */
const cleanupFolderChunks = async (folderId) => {
	const parentDir = path.join(UPLOAD_DIR, folderId);

	const removeChunkDirsRecursively = async (dirPath) => {
		if (!(await fsExtra.pathExists(dirPath))) return;

		const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });

		for (const entry of entries) {
			const fullPath = path.join(dirPath, entry.name);

			if (entry.isDirectory()) {
				if (entry.name.endsWith('_chunks')) {
					await fsExtra.remove(fullPath);
					console.log(`🧹 Removed chunk folder: ${fullPath}`);
				} else {
					// Recurse into subdirectories
					await removeChunkDirsRecursively(fullPath);
				}
			}
		}
	};

	try {
		await removeChunkDirsRecursively(parentDir);
		console.log(`✅ All chunk folders cleaned under: ${parentDir}`);
	} catch (err) {
		console.error(`❌ Cleanup failed for folder: ${folderId}`, err);
		throw new Error('Folder chunk cleanup failed');
	}
};


function sanitizePath(p) {
	return p.replace(/[^\w\s\-./]/g, '').replace(/\.\.[/\\]/g, '').replace(/^[/\\]/, '');
}


export const uploadFolderChunk = async (req, res) => {
	const fileId = req.headers['file-id'];
	const chunkNumber = req.headers['chunk-number'];
	const filePath = req.headers['file-path'];
	const canceled = req.headers['x-cancel'] === 'true';

	if (!fileId || !chunkNumber || !filePath) {
		console.warn('❌ Missing required headers', { fileId, chunkNumber, filePath });
		return res.status(400).json({ error: 'Missing required headers' });
	}

	const safePath = sanitizePath(filePath);
	const chunkDir = path.join(UPLOAD_DIR, fileId, safePath + '_chunks');
	const chunkPath = path.join(chunkDir, chunkNumber);

	if (canceled) {
		await fsExtra.remove(path.join(UPLOAD_DIR, fileId));
		console.log(`🛑 Upload cancelled for folder: ${fileId}`);
		return res.sendStatus(200);
	}

	try {
		if (!req.file || !req.file.buffer) {
			console.error('❌ req.file or req.file.buffer missing');
			return res.status(400).json({ error: 'Missing chunk data' });
		}

		await fsExtra.ensureDir(chunkDir);
		await fs.promises.writeFile(chunkPath, req.file.buffer);

		console.log(`✅ Chunk saved: ${chunkPath}`);
		res.sendStatus(200);
	} catch (err) {
		console.error('❌ Failed to save chunk', err);
		res.status(500).json({ error: 'Failed to save chunk' });
	}
};


export const mergeFolderChunks = async (req, res) => {
	const { folderId, files, userId, encrypted, sendingEmail } = req.body;
	// console.log("File Details: ",req.body);
	if (!folderId || !Array.isArray(files) || files.length === 0) {
		return res.status(400).json({ error: 'Invalid folder upload data' });
	}

	const uploadedFiles = [];

	for (const file of files) {
		const {
			relativePath,
			originalName,
			size,
			createdAt,
			expiresAt,
			isLocked,
			unlockTime,
			password,
			note,
		} = file;

		const safeRelativePath = sanitizePath(relativePath);
		const chunkFolder = path.join(UPLOAD_DIR, folderId, safeRelativePath + '_chunks');
		const finalFilename = `${Date.now()}-${originalName}`;
		const finalFilePath = path.join(UPLOAD_DIR, folderId, safeRelativePath);

		if (!(await fsExtra.pathExists(chunkFolder))) {
			console.warn(`❌ Missing chunk folder: ${chunkFolder}`);
			continue;
		}

		await fsExtra.ensureDir(path.dirname(finalFilePath));

		const chunkFiles = (await fs.promises.readdir(chunkFolder)).sort((a, b) => Number(a) - Number(b));
		const writeStream = fsExtra.createWriteStream(finalFilePath);

		for (const chunk of chunkFiles) {
			const chunkPath = path.join(chunkFolder, chunk);
			await pipeline(createReadStream(chunkPath), writeStream, { end: false });
		}

		writeStream.end();

		await new Promise((resolve, reject) => {
			writeStream.on('finish', resolve);
			writeStream.on('error', reject);
		});

		console.log(`✅ Merged file created: ${finalFilePath}`);

		// Save to DB
		const hashedPassword = password ? bcrypt.hashSync(password, bcrypt.genSaltSync(10)) : '';
		const expireTime = getExpiresTime(expiresAt || '30m');

		const savedFile = await File.create({
			fileId: folderId,
			filename: finalFilename,
			filePath: finalFilePath,
			folderPath: safeRelativePath,
			size: size || 0,
			shareUrl: `${process.env.CLIENT_URL}/d/${folderId}`,
			fileUrl: `${process.env.API_URL}/api/files/${finalFilename}`,
			downloadCount: 0,
			encrypted: !!encrypted,
			password: hashedPassword,
			userId: userId || null,
			note: note || '',
			sendingEmail: sendingEmail?.length > 0 ? sendingEmail : [],
			uploadedAt: createdAt ? new Date(createdAt) : new Date(),
			expiresAt: expireTime ? new Date(expireTime) : null,
			isLocked: !!isLocked,
			unlockTime: unlockTime || null,
			fileType: 'folder',
		});

		uploadedFiles.push(savedFile);

		if (userId) {
			try {
				const user = await User.findById(userId);
				if (user) {
					user.currentUploadedSize += size || 0;
					user.totalUploads += 1;
					await user.save();
				}
			} catch (err) {
				console.error('Error updating user upload size:', err);
			}
		}
	}

	// ✅ Cleanup after writing final files
	await cleanupFolderChunks(folderId);

	// ✅ Email notifications
	if (sendingEmail?.length > 0) {
		try {
			const { downloadNotificationEmail } = await getSettings();
			const sendTasks = sendingEmail.map(email => {
				const data = {
					filename: `${uploadedFiles.length} file(s) in folder`,
					link: `${process.env.CLIENT_URL}/d/${folderId}`,
					note: uploadedFiles[0]?.note || '',
				};
				const html = fillTemplate(downloadNotificationEmail, data);
				return sendEmail(email, 'Your folder is ready', '', html);
			});
			await Promise.all(sendTasks);
		} catch (err) {
			console.error('Error sending email notifications:', err);
		}
	}

	res.status(200).json({
		folderId,
		downloadUrl: `${process.env.CLIENT_URL}/d/${folderId}`,
		fileCount: uploadedFiles.length,
	});
};
export const downloadMultipleFiles = async (req, res) => {
	try {
		const { fileIds } = req.body;

		if (!fileIds || !Array.isArray(fileIds)) {
			return res.status(400).json({ error: 'fileIds array required' });
		}

		const files = await File.find({ _id: { $in: fileIds } });

		if (!files || files.length === 0) {
			return res.status(404).json({ error: 'No files found' });
		}

		// Set response headers before piping archive
		res.setHeader('Content-Type', 'application/zip');
		res.setHeader('Content-Disposition', 'attachment; filename=files.zip');

		const archive = archiver('zip', { zlib: { level: 9 } });

		// Attach error handler to avoid silent failures
		archive.on('error', (err) => {
			console.error('Archiving error:', err);
			res.status(500).end();
		});

		// Pipe archive to response
		archive.pipe(res);

		for (const file of files) {
			// Construct absolute path to the uploaded file
			const filePath = path.join(UPLOAD_DIR,file.fileId, file.folderPath);
			console.log("filePath", filePath)
			if (fs.existsSync(filePath)) {
				archive.file(filePath, { name: file.filename });
			} else {
				console.warn('File not found on disk:', filePath);
			}
		}

		// Finalize the archive and ensure it's sent
		await archive.finalize();
	} catch (err) {
		console.error('ZIP download failed:', err);
		if (!res.headersSent) {
			res.status(500).json({ error: 'Download failed' });
		}
	}
};
export const downloadFolderFileById = async (req, res) => {
	const { folderId, fileId } = req.params;

	if (!folderId || !fileId) {
		return res.status(400).json({ error: 'Missing folderId or fileId' });
	}

	// You can still use folderId if needed to scope the search
	const file = await File.findOne({ _id: fileId });
	if (!file) {
		return res.status(404).json({ error: 'File not found' });
	}

	const filePath = path.join(UPLOAD_DIR, file.fileId, file.folderPath);

	if (!fs.existsSync(filePath)) {
		return res.status(404).json({ error: 'File not found on disk' });
	}

	// ✅ Infer MIME type from filename extension
	const mimeType = mime.lookup(file.filename) || 'application/octet-stream';

	// ✅ Set headers
	res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.filename)}"`);
	res.setHeader('Content-Type', mimeType);

	// ✅ Stream the file
	const stream = fs.createReadStream(filePath);
	stream.pipe(res);
};



export const downloadFolderById = async (req, res) => {
	const { folderId } = req.params;

	if (!folderId) {
		return res.status(400).json({ error: 'Missing folderId' });
	}

	// Fetch all files linked to this folderId from DB
	const files = await File.find({ fileId: folderId });

	if (!files || files.length === 0) {
		return res.status(404).json({ error: 'No files found for this folder' });
	}

	try {
		res.setHeader('Content-Type', 'application/zip');
		res.setHeader('Content-Disposition', `attachment; filename="${folderId}.zip"`);

		const archive = archiver('zip', { zlib: { level: 9 } });
		archive.on('error', (err) => {
			console.error('❌ Archive error:', err);
			res.status(500).end();
		});

		archive.pipe(res);

		// Add each file from chunks manually
		for (const fileMeta of files) {
			const { folderPath, filename, originalName = filename } = fileMeta;
			const chunksDir = path.join(UPLOAD_DIR, folderId, folderPath + '_chunks');
			const filePathInZip = folderPath.replace(/\\/g, '/'); // for cross-platform zip path

			if (!fs.existsSync(chunksDir)) {
				console.warn(`❌ Skipped: Missing chunks dir ${chunksDir}`);
				continue;
			}

			const chunkFiles = (await fs.promises.readdir(chunksDir)).sort((a, b) => Number(a) - Number(b));
			const passThroughStream = new fs.PassThrough();

			archive.append(passThroughStream, { name: filePathInZip });

			for (const chunkName of chunkFiles) {
				const chunkPath = path.join(chunksDir, chunkName);
				await new Promise((resolve, reject) => {
					const stream = fs.createReadStream(chunkPath);
					stream.on('error', reject);
					stream.on('end', resolve);
					stream.pipe(passThroughStream, { end: false });
				});
			}
			passThroughStream.end();
			console.log(`✅ Added ${filePathInZip} to zip`);
		}

		await archive.finalize();
		console.log(`📦 Folder ${folderId} streamed as zip`);
	} catch (err) {
		console.error('❌ Failed to stream folder zip', err);
		res.status(500).json({ error: 'Download failed' });
	}
};

export const getAllFolders = async (req, res) => {
	const userId = req.user.id;
	if (!userId) return res.status(400).json({ error: 'User ID is required' });

	try {
		const allUserFiles = await File.find({ userId }).lean();

		const folderGroups = new Map();

		for (const file of allUserFiles) {
			if (!folderGroups.has(file.fileId)) {
				folderGroups.set(file.fileId, []);
			}
			folderGroups.get(file.fileId).push(file);
		}

		const response = [];

		function buildTree(files) {
			const root = [];
			const pathMap = new Map();
			let totalSize = 0;

			const sortedFiles = files.sort((a, b) =>
				a.folderPath.localeCompare(b.folderPath)
			);

			for (const file of sortedFiles) {
				const pathParts = file.folderPath.split('/');
				let currentPath = '';
				let currentParent = root;

				pathParts.forEach((part, index) => {
					const isLast = index === pathParts.length - 1;
					currentPath = currentPath ? `${currentPath}/${part}` : part;

					if (!pathMap.has(currentPath)) {
						const node = {
							type: isLast ? 'file' : 'folder',
							name: part,
							...(isLast ? { size: file.size } : { children: [] })
						};
						pathMap.set(currentPath, node);
						currentParent.push(node);

						if (isLast && file.size) {
							totalSize += file.size;
						}
					}

					if (!isLast) {
						currentParent = pathMap.get(currentPath).children;
					}
				});
			}

			return { tree: root, totalSize };
		}

		for (const [folderId, files] of folderGroups.entries()) {
			const sample = files[0];

			const { tree, totalSize } = buildTree(files);

			response.push({
				folderId,
				name: sample.folderPath?.split('/')?.[0] || 'Unnamed Folder',
				size: totalSize,
				filesCount: files.length,
				shareWith: sample.sendingEmail || [],
				shareUrl: sample.shareUrl || `${process.env.CLIENT_URL}/d/${folderId}`,
				createdAt: sample.uploadedAt || sample.createdAt,
				tree,
				totalFolderSize: totalSize // ✅ New field added
			});
		}

		return res.status(200).json({
			success: true,
			message: 'All folders fetched successfully',
			folders: response
		});
	} catch (err) {
		console.error('Error in getAllFolders:', err);
		return res.status(500).json({ error: 'Failed to fetch folders' });
	}
};


export const getFolderTree = async (req, res) => {
	const { folderId } = req.params;

	if (!folderId) return res.status(400).json({ error: 'Missing folderId' });

	const files = await File.find({ fileId: folderId });
	// console.log("File Details: ",files);
	const status = {
		images: 0,
		videos: 0,
		documents: 0,
		audio: 0,
		archives: 0,
		code: 0,
		other: 0
	};

	function getFileCategory(filename) {
		const ext = filename.split('.').pop().toLowerCase();

		const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp'];
		const videoExts = ['mp4', 'mov', 'avi', 'wmv', 'mkv', 'webm'];
		const docExts = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'md'];
		const audioExts = ['mp3', 'wav', 'aac', 'ogg', 'flac'];
		const archiveExts = ['zip', 'rar', '7z', 'tar', 'gz'];
		const codeExts = ['js', 'ts', 'html', 'css', 'py', 'cpp', 'java', 'json', 'xml'];

		if (imageExts.includes(ext)) return 'images';
		if (videoExts.includes(ext)) return 'videos';
		if (docExts.includes(ext)) return 'documents';
		if (audioExts.includes(ext)) return 'audio';
		if (archiveExts.includes(ext)) return 'archives';
		if (codeExts.includes(ext)) return 'code';
		return 'other';
	}

	function buildTree(files) {
		const root = [];
		const pathMap = new Map();
		let totalSize = 0;

		const sortedFiles = files.sort((a, b) =>
			a.folderPath.localeCompare(b.folderPath)
		);

		for (const file of sortedFiles) {
			const pathParts = file.folderPath.split('/');
			let currentPath = '';
			let currentParent = root;

			pathParts.forEach((part, index) => {
				const isLast = index === pathParts.length - 1;
				currentPath = currentPath ? `${currentPath}/${part}` : part;

				if (!pathMap.has(currentPath)) {
					const node = {
						type: isLast ? 'file' : 'folder',
						id:uuidv4(), // generate unique ID
						isExpanded: true,
						name: part,
						...(isLast ? {
							size: file.size,
							id: file._id,
							path: file.folderPath,
							filename: file.filename,
							url: file.fileUrl,
							note: file.note,
							uploadedAt: file.uploadedAt
						} : { children: [] })
					};

					pathMap.set(currentPath, node);
					currentParent.push(node);

					if (isLast && file.size) {
						totalSize += file.size;
						const category = getFileCategory(file.filename || '');
						status[category]++;
					}
				}

				if (!isLast) {
					currentParent = pathMap.get(currentPath).children;
				}
			});
		}

		return { tree: root, totalSize };
	}

	const { tree, totalSize } = buildTree(files);
	const sample = files[0] || {};

	res.status(200).json({
		success: true,
		message: "Folder tree fetched successfully",
		metaData: {
			folderId,
			name: sample.folderPath?.split('/')?.[0] || 'Unnamed Folder',
			notes: sample.note,
			size: totalSize,
			downloadCount: sample.downloadCount ?? 0,
			shareCount: sample.shareCount ?? 0,
			filesCount: files.length,
			shareWith: sample.sendingEmail || [],
			shareUrl: sample.shareUrl || `${process.env.CLIENT_URL}/d/${folderId}`,
			createdAt: sample.uploadedAt || sample.createdAt,
			tree,
			totalFolderSize: totalSize,
			stats:status, // ✅ File type count breakdown
			createdAt: sample.createdAt,
			updatedAt: sample.updatedAt
		}
	});
};


const cleanupChunks = async (fileId) => {
    const chunkDir = path.join(UPLOAD_DIR, fileId);
    try {
        const exists = await fsExtra.pathExists(chunkDir);
        if (exists) {
            await fsExtra.remove(chunkDir);
            console.log(`Cleaned up chunks for fileId: ${fileId}`);
        }
    } catch (err) {
        console.error(`Failed to cleanup chunks for fileId: ${fileId}`, err);
        throw new Error('Cleanup failed');
    }
};
export const uploadChunk = async (req, res) => {
	const fileId = req.headers['file-id'];
	const chunkNumber = req.headers['chunk-number'];
	const canceled = req.headers['x-cancel'] === 'true';

	const chunkDir = path.join(UPLOAD_DIR, fileId);

	if (canceled) {
		await cleanupChunks(fileId);
		return res.sendStatus(200);
	}

	await ensureDir(chunkDir);
	const chunkPath = path.join(chunkDir, chunkNumber);

	await writeFile(chunkPath, req.file.buffer);
	res.sendStatus(200);
};


export const mergeChunks = async (req, res) => {
    const { fileId, filename, size, userId, encrypted, sendingEmail, canceled } = req.body;

	// console.log("File Details: ",req.body);
	const chunkDir = path.join(UPLOAD_DIR, fileId);

	if (canceled) {
		await cleanupChunks(fileId);
		return res.status(200).json({ fileUrl: '', fileId: '' });
	}

	const finalFilename = `${Date.now()}-${filename}`;
	const finalFilePath = path.join(UPLOAD_DIR, finalFilename);
	const chunkFiles = (await readdir(chunkDir)).sort((a, b) => Number(a) - Number(b));

	const writeStream = createWriteStream(finalFilePath);

	for (const chunk of chunkFiles) {
		const chunkPath = path.join(chunkDir, chunk);
		await pipeline(createReadStream(chunkPath), writeStream, { end: false });
	}

	writeStream.end();

	await new Promise((resolve, reject) => {
		writeStream.on('finish', resolve);
		writeStream.on('error', reject);
	});

	await remove(chunkDir);
    const expiresAt = getExpiresTime(req.body.expiresAt);
    console.log("file ExpirationTime ",expiresAt);
	const hashedPassword = req.body.password
		? bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(10))
		: '';

	const fileRecord = await File.create({
		fileId,
		filename: finalFilename,
		filePath: finalFilePath,
		size,
		shareUrl: `${process.env.CLIENT_URL}/d/${fileId}`,
		fileUrl: `${process.env.API_URL}/api/files/${path.basename(finalFilePath)}`,
		downloadCount: 0,
		encrypted: encrypted ?? false,
		password: hashedPassword,
		userId: userId || null,
		note: req.body.note || '',
		sendingEmail: sendingEmail && sendingEmail.length > 0 ? sendingEmail : [],
		uploadedAt: req.body.createdAt ? new Date(req.body.createdAt) : new Date(),
		expiresAt: expiresAt ? new Date(expiresAt) : null,
		isLocked: req.body.isLocked || false,
		unlockTime: req.body.unlockTime || null,
		fileType: 'file',
	});

	if (userId) {
		try {
			const user = await User.findById(userId);
			if (user) {
				user.currentUploadedSize += size;
				user.totalUploads += 1;
				await user.save();
			}
		} catch (err) {
			console.error('Error updating user:', err);
		}
	}

	if (sendingEmail) {
		const {downloadNotificationEmail} = await getSettings();
		const sendingEmailPromise = sendingEmail.map(async (email) => {
			try {
				const data = {
					filename: `${fileRecord.filename}`,
					link: `${process.env.CLIENT_URL}/d/${fileId}`,
					note: `${fileRecord.note}`,
				};
				const template = fillTemplate(downloadNotificationEmail, data);
				sendEmail(email, 'Your file is ready', '', template);
			} catch (err) {
				console.error('Error sending email:', err);
			}
		})
		Promise.all(sendingEmailPromise);
		/* try {
			const {downloadNotificationEmail} = await getSettings();
			const data ={
				filename: `${fileRecord.filename}`,
				link: `${process.env.CLIENT_URL}/d/${fileId}`,
				note: `${fileRecord.note}`,
			}
			const template = fillTemplate(downloadNotificationEmail, data);
			sendEmail(fileRecord.sendingEmail, 'Your file is ready', '', template);
		} catch (err) {
			console.error('Error sending email:', err);
		} */
	}

	res.status(200).json({
		fileUrl: fileRecord.fileUrl,
		fileId: fileRecord.fileId,
		filePath: finalFilePath,
		downloadUrl: fileRecord.shareUrl,
	});
};




export const mergeFilesIntoZip = async (req, res) => {
	const { filePaths, fileId} = req.body;

	if (!Array.isArray(filePaths) || filePaths.length === 0) {
		return res.status(400).json({ error: 'No file paths provided.' });
	}

	const zipPath = path.join(UPLOAD_DIR, fileId);
	const output = createWriteStream(zipPath);
	const archive = archiver('zip', { zlib: { level: 9 } });

	output.on('close', () => {
		const fileUrl = `${process.env.API_URL}/api/files/${path.basename(zipPath)}`;
		res.status(200).json({ zipUrl: fileUrl, size: archive.pointer() });
	});

	archive.on('error', (err) => {
		console.error('Archiving error:', err);
		res.status(500).json({ error: 'Failed to create zip' });
	});

	archive.pipe(output);

	for (const filePath of filePaths) {
		const fullPath = path.resolve(UPLOAD_DIR, filePath);
		if (await fsExtra.pathExists(fullPath)) {
			archive.file(fullPath, { name: path.basename(fullPath) });
		}
	}

	await archive.finalize();
};

export const cancelUpload = async (req, res) => {
    const { fileId } = req.body;
    console.log("cancel upload for fileId: ", fileId);

    if (!fileId) {
        return res.status(400).json({ error: 'fileId is required' });
    }
    
    const chunkDir = path.join(UPLOAD_DIR, fileId);

	// Use fs.stat to check existence instead of fs.access with a callback
	await prm.stat(chunkDir); // ✅ Checks if directory exists

	// Remove the chunk directory and its contents
	await prm.rm(chunkDir, { recursive: true, force: true });
	await File.findOneAndDelete({fileId:fileId});
	return res.status(200).json({ message: 'Upload canceled and chunks deleted' });
};


export const deleteFile = async (req, res) => {
	const fileId = req.params.id;
	if(!fileId) return res.status(400).json({ message: 'File not found' });
	const file = await File.findOneAndDelete({fileId});
	console.log("Delete: ",fileId,file);
	if(!file){
		return res.status(404).json({ message: 'File not found' });
	}
	if(file.userId){
		const user = await User.findById(file.userId);
		if(user){
			user.currentUploadedSize -= file.size;
			await user.save();
		}
	}
	if (!file) {
		return res.status(404).json({ message: 'File not found' });
	}
	await remove(file.filePath);
	res.status(200).json({ message: 'File deleted successfully' });
}
export const getDownloadUrl = async(req,res)=>{
    console.log("Fetching download URL for fileId: ", req.params.id);
	if(!req.params.id) return res.status(400).json({ message: 'No Id Provided' });
	const file = await File.findOne({ fileId: req.params.id }).populate('userId','_id name email');
	if(!file){
		return res.status(404).json({ message: 'File not found' });
	}
    // ✅ Check if file is expired
    if (file.expiresAt && new Date() > new Date(file.expiresAt)) {
        await fsExtra.remove(file.filePath)
        await File.deleteOne({ _id: file._id });
        return res.status(404).json({ message: 'File has expired and was removed' });
    }
	file.downloadCount++;

	/* if(file.userId){
		if(file.userId.email){
			const {someoneDownloadingNotificationEmail} = await getSettings();
			const data ={
				filename: `${file.filename}`,
				downloaderName:'UnAnonymous',
				downloadTime: new Date().toLocaleString(),
				downloaderEmail: file.userId.email
			}
			const template = fillTemplate(someoneDownloadingNotificationEmail, data);
			await sendEmail(file.userId.email, 'Your file is Downloaded', '', template);
		}
	} */
	await file.save();
	res.json(file);
}
export const downloadFile = async (req, res) => {
	const { id:fileId } = req.params;

	const fileRecord = await File.findOne({ fileId });
	if (!fileRecord) {
		return res.status(404).json({ message: 'File not found' });
	}
    // ✅ Check if file is expired
    if (fileRecord.expiresAt && new Date() > new Date(fileRecord.expiresAt)) {
        await fsExtra.remove(fileRecord.filePath)
        await File.deleteOne({ _id: fileRecord._id });
        return res.status(404).json({ message: 'File has expired and was removed' });
    }
	/* if(fileRecord.userId){
		if(fileRecord.userId.email){
			const {someoneDownloadingNotificationEmail} = await getSettings();
			const data ={
				filename: `${fileRecord.filename}`,
				downloaderName:'UnAnonymous',
				downloadTime: new Date().toLocaleString(),
				downloaderEmail: fileRecord.userId.email
			}
			const template = fillTemplate(someoneDownloadingNotificationEmail, data);
			sendEmail(fileRecord.userId.email, 'Your file is Downloaded', '', template);
		}
	} */

	const filePath = fileRecord.filePath;

	const fileStream = createReadStream(filePath, { start: 0 });

	let iv;
	let decipher;
	let decryptedStream;

	let hasReadIV = false;

	// Read the IV first (first 16 bytes of the file)
	fileStream.on('readable', () => {
		if (!hasReadIV) {
			const chunk = fileStream.read(IV_LENGTH);
			if (chunk) {
				iv = chunk;
				hasReadIV = true;

				decipher = createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
				decryptedStream = fileStream.pipe(decipher);

				res.setHeader('Content-Disposition', `attachment; filename="${fileRecord.filename}"`);
				res.setHeader('Content-Type', 'application/octet-stream');

				decryptedStream.pipe(res);
			}
		}
	});

	fileStream.on('error', (err) => {
		console.error('File stream error:', err);
		res.status(500).json({ message: 'Error reading the file' });
	});
};


export const downloadChunkedFile = async (req, res) => {
	const { fileId } = req.params;
	const range = req.headers.range;

	if (!range) return res.status(416).send('Range header required.');

	const fileRecord = await File.findOne({ fileId });
	if (!fileRecord) return res.status(404).send('File not found.');
    if (fileRecord.expiresAt && new Date() > new Date(fileRecord.expiresAt)) {
        await fsExtra.remove(fileRecord.filePath)
        await File.deleteOne({ _id: fileRecord._id });
        return res.status(404).json({ message: 'File has expired and was removed' });
    }
	const filePath = fileRecord.filePath;
	const fileSize = (await fsExtra.stat(filePath)).size;

	const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
	const start = parseInt(startStr, 10);
	const end = parseInt(endStr, 10) || fileSize - 1;
	const chunkSize = end - start + 1;

	// Read IV (first 16 bytes of file)
	const fd = await fs.promises.open(filePath, 'r');
	const ivBuffer = Buffer.alloc(16);
	await fd.read(ivBuffer, 0, 16, 0); // Read IV from offset 0
	await fd.close();

	const adjustedStart = start + 16;
	const adjustedEnd = end + 16;

	const readStream = fs.createReadStream(filePath, {
		start: adjustedStart,
		end: adjustedEnd,
	});

	const counter = Buffer.from(ivBuffer);
	const blockSize = 16;
	const counterBlocksToSkip = Math.floor(start / blockSize);

	// Add counter offset (CTR mode)
	let carry = counterBlocksToSkip;
	for (let i = 15; i >= 0 && carry > 0; i--) {
		const sum = counter[i] + (carry & 0xff);
		counter[i] = sum & 0xff;
		carry >>= 8;
	}

	const decipher = createDecipheriv('aes-256-ctr', ENCRYPTION_KEY, counter);
	res.writeHead(206, {
		'Content-Range': `bytes ${start}-${end}/${fileSize - 16}`,
		'Accept-Ranges': 'bytes',
		'Content-Length': chunkSize,
		'Content-Type': 'application/octet-stream',
		'Content-Disposition': `attachment; filename="${fileRecord.filename}"`,
	});

	readStream.pipe(decipher).pipe(res);
};



export const tryDecryptFile = async(req,res)=>{
	if(!req.params.id) return res.status(400).json({ message: 'No Id Provided' });
	const{password} = req.query;
	if(!password) return res.status(400).json({ message: 'Password is required' });
	const file = await File.findOne({ fileId: req.params.id });
    if (file.expiresAt && new Date() > new Date(file.expiresAt)) {
        await fsExtra.remove(file.filePath)
        await File.deleteOne({ _id: file._id });
        return res.status(404).json({ message: 'File has expired and was removed' });
    }
	if(!file){
		return res.status(404).json({ message: 'File not found' });
	}
	if(file.encrypted){
		if(!password) return res.status(400).json({ message: 'Password is required' });
		const isMatch = bcrypt.compare(password,file.password || '');
		if(!isMatch){
			return res.status(401).json({ message: 'Incorrect password' });
		}
	}
	file.encrypted = false;
	file.password = null;
	await file.save();
	res.status(200).json({success:true,message:"File decrypted successfully"});
}

export const getShareFile = async (req, res) => {
    const { id } = req.params;
    const share = await File.findOne({ fileId: id });

    if (!share) {
        return res.status(404).json({ message: 'File not found' });
    }

    // ✅ Check if file is expired
    if (share.expiresAt && new Date() > new Date(share.expiresAt)) {
        await fsExtra.remove(share.filePath)
        await File.deleteOne({ _id: share._id });
        return res.status(404).json({ message: 'File has expired and was removed' });
    }

    // Increment share count
    share.shareCount++;
    await share.save();

    res.json(share);
}

export const setShareFiles = async(req,res)=>{
	const {id} = req.params;
	const file = await File.findOne({ fileId: id });
	if(!file){
		return res.status(404).json({ message: 'File not found' });
	}
    // ✅ Check if file is expired
    if (file.expiresAt && new Date() > new Date(file.expiresAt)) {
        await fsExtra.remove(file.filePath)
        await File.deleteOne({ _id: file._id });
        return res.status(404).json({ message: 'File has expired and was removed' });
    }
	file.sharedWith++;
	await file.save();
	if(req.body.userId){
		const user = await User.findById(req.body.userId);
		user.totalFileShares++;
		await user.save();
	}
	res.status(200).json({success:true,message:"File shared successfully"});
}


export const getUsersShareFiles = async(req,res)=>{
    // console.log("fetch all shared files for user id : ",req.user.id)
	// console.log("query: ",req.query);
	const {
		page = 1,
		limit = 10,
		keyword,
		sortBy = 'createdAt',
		sortDirection = 'desc',
		dateRangeStart,
		dateRangeEnd,
		fileType,
		sizeRangeMin,
		sizeRangeMax,
	} = req.query;
	const pageInt = parseInt(page);
	const limitInt = parseInt(limit);
	const sort = {};
    const filter = {
        userId:req.user.id
    };
	if (sortBy) {
		sort[sortBy] = sortDirection === 'asc' ? 1 : -1;
	}
	if (keyword && keyword?.trim()) {
		const currentKeyword = keyword.trim();
		console.log("Keyword:", keyword);

		filter.$or = [
			{ filename: { $regex: currentKeyword, $options: 'i' } },
			{ 'userId.email': { $regex: currentKeyword, $options: 'i' } },
			{
				$expr: {
					$regexMatch: {
						input: { $toString: "$size" },
						regex: currentKeyword,
						options: "i"
					}
				}
			}
		];
	}
	if (fileType && fileType !== 'all') {
		filter.fileType = { $regex: `^${fileType}`, $options: 'i' }; // allows partial matches like "image/"
	}

	// Size filter
	if (sizeRangeMin || sizeRangeMax) {
		filter.size = {};
		if (sizeRangeMin) filter.size.$gte = parseInt(sizeRangeMin);
		if (sizeRangeMax) filter.size.$lte = parseInt(sizeRangeMax);
	}

	// Date range filter
	if (dateRangeStart || dateRangeEnd) {
		filter.createdAt = {};
		if (dateRangeStart) filter.createdAt.$gte = new Date(dateRangeStart);
		if (dateRangeEnd) filter.createdAt.$lte = new Date(dateRangeEnd);
	}


	const skip = (pageInt - 1) * limitInt;

	const files = await File.find(filter)
		.sort(sort) // optional: newest first
		.skip(skip)
		.limit(limitInt).populate('userId');

	const total = await File.countDocuments(); // total for pagination UI

	res.status(200).json({
		success: true,
		message: "Files fetched successfully",
		files,
		pagination: {
			total,
			page:pageInt,
			limit:limitInt,
			totalPages: Math.ceil(total / limitInt),
		},
	});
}
export const getRecentUploads = async(req,res)=>{
	const files = await File.find().sort({createdAt:-1}).limit(4);
    res.status(200).json({files});
}

export const downloadChunkFiles = async (req, res) => {
	const { id, chunkIndex } = req.params;
	console.log(`Downloading chunk ${chunkIndex} for file ${id}`);

	const file = await File.findOne({ fileId: id }).populate('userId','_id name email');
	if (!file) return res.status(404).json({ message: 'File not found' });

	// ✅ Check if file is expired
	if (file.expiresAt && new Date(file.expiresAt) < new Date()) {
		return res.status(410).json({ message: 'This file has expired.' }); // 410 Gone
	}
	if(file.userId){
		if(file.userId.email){
			const {someoneDownloadingNotificationEmail} = await getSettings();
			const data ={
				filename: `${file.filename}`,
				downloaderName:'UnAnonymous',
				downloadTime: new Date().toLocaleString(),
				downloaderEmail: file.userId.email
			}
			const template = fillTemplate(someoneDownloadingNotificationEmail, data);
			sendEmail(file.userId.email, 'Your file is Downloaded', '', template);
		}
	}

	const chunkSize = 1024 * 1024; // 1MB
	const index = parseInt(chunkIndex);
	if (isNaN(index) || index < 0) {
		return res.status(400).json({ message: 'Invalid chunk index.' });
	}

	const filePath = file.filePath;
	const stat = fs.statSync(filePath);
	const start = chunkSize * index;
	const end = Math.min(start + chunkSize - 1, stat.size - 1);

	if (start >= stat.size) {
		return res.status(416).send('Requested range not satisfiable');
	}

	const stream = fs.createReadStream(filePath, { start, end });
	stream.on('error', (err) => {
		console.error('Stream error:', err);
		res.status(500).end('Error reading file');
	});

	res.set({
		'Content-Range': `bytes ${start}-${end}/${stat.size}`,
		'Content-Length': end - start + 1,
		'Content-Type': 'application/octet-stream',
	});

	stream.pipe(res);
};


/* export const downloadChunkFiles = async (req, res) => {
    // const ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_KEY, 'hex'); // 32 bytes
    // const IV_LENGTH = 16; // bytes
    try {
        const { id, chunkIndex } = req.params;
        console.log(`Downloading decrypted chunk ${chunkIndex} for file ${id}`);

        const file = await File.findOne({ fileId: id });
        if (!file) return res.status(404).json({ message: 'File not found' });

        const chunkSize = 1024 * 1024; // 1MB
        const index = parseInt(chunkIndex);
        if (isNaN(index) || index < 0) {
            return res.status(400).json({ message: 'Invalid chunk index.' });
        }

        const filePath = file.filePath;
        const stat = fs.statSync(filePath);
        const fileSize = stat.size;

        // First 16 bytes are IV
        const start = chunkSize * index;
        const end = Math.min(start + chunkSize - 1, fileSize - IV_LENGTH - 1);

        if (start >= fileSize - IV_LENGTH) {
            return res.status(416).send('Requested range not satisfiable');
        }

        // Get IV from file
        const ivBuffer = Buffer.alloc(IV_LENGTH);
        const fd = await fs.promises.open(filePath, 'r');
        await fd.read(ivBuffer, 0, IV_LENGTH, 0); // Read IV from beginning
        await fd.close();

        const counter = Buffer.from(ivBuffer);
        const blockSize = 16;
        const blockOffset = Math.floor(start / blockSize);

        // Increment counter by block offset
        let carry = blockOffset;
        for (let i = 15; i >= 0 && carry > 0; i--) {
            const sum = counter[i] + (carry & 0xff);
            counter[i] = sum & 0xff;
            carry >>= 8;
        }

        const decipher = createDecipheriv('aes-256-ctr', ENCRYPTION_KEY, counter);

        const adjustedStart = start + IV_LENGTH;
        const adjustedEnd = adjustedStart + (end - start);

        const stream = fs.createReadStream(filePath, {
            start: adjustedStart,
            end: adjustedEnd,
        });

        stream.on('error', (err) => {
            console.error('Stream error:', err);
            res.status(500).end('Error reading file');
        });

        res.set({
            'Content-Range': `bytes ${start}-${end}/${fileSize - IV_LENGTH}`,
            'Content-Length': end - start + 1,
            'Content-Type': 'application/octet-stream',
        });

        stream.pipe(decipher).pipe(res);

    } catch (error) {
        console.error('Download chunk error:', error);
        res.status(500).json({ message: 'Internal server error while processing chunk.' });
    }
};
 */