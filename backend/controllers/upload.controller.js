import path from 'path';
import File from '../models/File.model.js';
import fsExtra from 'fs-extra';
import { UPLOAD_DIR } from '../lib/multer.utils.js';
import User from '../models/user.model.js';
import archiver from 'archiver';
const { ensureDir, writeFile, readdir, createWriteStream, readFile, remove } = fsExtra;


export const mergeFilesIntoZip = async (req, res) => {
	try {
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

	} catch (err) {
		console.error('Merge to zip error:', err);
		res.status(500).json({ error: 'Internal server error' });
	}
};
export const uploadChunk = async (req, res) => {
	const fileId = req.headers['file-id'];
	const chunkNumber = req.headers['chunk-number'];
	// console.log("Chunk Details: ",req.headers);
	const chunkDir = path.join(UPLOAD_DIR, fileId);
	await ensureDir(chunkDir);

	const chunkPath = path.join(chunkDir, chunkNumber);
	await writeFile(chunkPath, req.file.buffer);
	res.sendStatus(200);
}

export const mergeChunks = async (req, res) => {
	const { fileId, filename,size,userId,sendingEmail,merge2 } = req.body;
	console.log("Merge Details: ",req.body);
	const chunkDir = path.join(UPLOAD_DIR, fileId);
	const filePath = path.join(UPLOAD_DIR, `${Date.now()}-${filename}`);

	const chunkFiles = await readdir(chunkDir);
	const sortedChunks = chunkFiles.sort((a, b) => Number(a) - Number(b));

	const writeStream = createWriteStream(filePath);

	for (const chunk of sortedChunks) {
		const chunkPath = path.join(chunkDir, chunk);
		const buffer = await readFile(chunkPath);
		writeStream.write(buffer);
	}

	writeStream.end();
	writeStream.on('finish', async () => {
		try {
			await remove(chunkDir); // Clean up chunk directory
			const fileRecord = await File.create({
				fileId,
				filename,
				filePath,
				size,
				fileUrl: `${process.env.API_URL}/api/files/${path.basename(filePath)}`,
				downloadCount: 0,
				encrypted: req.body.encrypted ?? false,
				password: req.body.password || '',
				userId: userId !== '' ? userId : null,
				note: req.body.note || '',
				sendingEmail: sendingEmail || '',
				uploadedAt: req.body.createdAt ? new Date(req.body.createdAt) : new Date(),
				expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
			});

			try {
				if(userId){
					const user = await User.findById(userId);
					if(user){
						user.currentUploadedSize += size;
						await user.save();
					}
				}
				
			} catch (error) {
				console.error('Error updating user:', error);
			}


			res.status(200).json({
				fileUrl: fileRecord.fileUrl,
				fileId: fileRecord.fileId,
				filePath,
			});
		} catch (err) {
			console.error('Error saving file metadata:', err);
			res.status(400).json({ error: 'Failed to save file metadata' });
		}
	});
}



export const deleteFile = async (req, res) => {
	const fileId = req.params.id;
	console.log("File Id: ",fileId);
	if(!fileId) return res.status(400).json({ error: 'File not found' });
	const file = await File.findByIdAndDelete(fileId);
	if(file.userId){
		const user = await User.findById(file.userId);
		if(user){
			user.currentUploadedSize -= file.size;
			await user.save();
		}
	}
	if (!file) {
		return res.status(404).json({ error: 'File not found' });
	}
	await remove(file.filePath);
	res.status(200).json({ message: 'File deleted successfully' });
}
export const getDownloadUrl = async(req,res)=>{
	const file = await File.findOne({ fileId: req.params.id });
	if(!file){
		return res.status(404).json({ error: 'File not found' });
	}
	file.downloadCount++;
	await file.save();
	res.json(file);
}

export const getShareFile = async (req, res) => {
	const share = await File.findOne({ fileId: req.params.id });
	console.log("share-file: ",share);
	if(!share){
		return res.status(404).json({ error: 'File not found' });
	}
	res.json(share);
}


export const getUsersShareFiles = async(req,res)=>{
	const files = await File.find({userId:req.user.id});
	// console.log("files: ",files);
	res.status(200).json({files});
}
export const getRecentUploads = async(req,res)=>{
	const files = await File.find().sort({createdAt:-1}).limit(4);
	console.log("recent: ",files);
	res.status(200).json({files});
}

