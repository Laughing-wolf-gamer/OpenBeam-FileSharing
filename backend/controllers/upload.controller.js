import path from 'path';
import File from '../models/File.model.js';
import fsExtra from 'fs-extra';
import { UPLOAD_DIR } from '../lib/multer.utils.js';
import User from '../models/user.model.js';
import archiver from 'archiver';
import { sendEmail } from '../lib/email.controller.js';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import { createReadStream,promises as prm } from 'fs';
import { pipeline } from 'stream/promises';
const { ensureDir, writeFile, readdir, createWriteStream, readFile, remove } = fsExtra;

const cleanupChunks = async (fileId) => {
    const chunkDir = path.join(UPLOAD_DIR, fileId);
    try {
        const exists = await fsExtra.pathExists(chunkDir);
        if (exists) {
            await fsExtra.remove(chunkDir); // Removes the directory and all files inside
            console.log(`Cleaned up chunks for fileId: ${fileId}`);
        }
    } catch (err) {
        console.error(`Failed to cleanup chunks for fileId: ${fileId}`, err);
        throw new Error('Cleanup failed');
    }
};

export const uploadChunk = async (req, res) => {
    try {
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
    } catch (err) {
        console.error('Error uploading chunk:', err);
        res.status(500).json({ message: 'Failed to upload chunk' });
    }
};


export const mergeChunks = async (req, res) => {
    const { fileId, filename, size, userId, encrypted, sendingEmail, canceled,linkWithKey } = req.body;

    try {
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

        const hashedPassword = req.body.password
            ? bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(10))
            : '';

        const fileRecord = await File.create({
            fileId,
            filename: finalFilename,
            filePath: finalFilePath,
            size,
            shareUrl: `${process.env.CLIENT_URL}/d/${fileId}${linkWithKey}`,
            fileUrl: `${process.env.API_URL}/api/files/${path.basename(finalFilePath)}`,
            downloadCount: 0,
            encrypted: encrypted ?? false,
            password: hashedPassword,
            userId: userId || null,
            note: req.body.note || '',
            sendingEmail: sendingEmail || '',
            uploadedAt: req.body.createdAt ? new Date(req.body.createdAt) : new Date(),
            expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
            isLocked: req.body.isLocked || false,
            unlockTime: req.body.unlockTime || null,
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
            try {
                const html = `
                    <div style="font-family: Arial; color: #333; max-width: 600px; margin: auto;">
                        <h2 style="color: #4f46e5;">File Uploaded Successfully</h2>
                        <p>Your file <strong>${fileRecord.filename}</strong> is ready.</p>
                        <a href="${process.env.CLIENT_URL}/d/${fileId}" 
                           style="background: #4f46e5; color: white; padding: 10px 15px; border-radius: 5px; text-decoration: none;">
                            Download File
                        </a>
                        <p style="font-size: 12px; color: #888;">If you didn’t request this, just ignore this email.</p>
                    </div>
                `;
                await sendEmail(fileRecord.sendingEmail, 'Your file is ready', '', html);
            } catch (err) {
                console.error('Error sending email:', err);
            }
        }

        res.status(200).json({
            fileUrl: fileRecord.fileUrl,
            fileId: fileRecord.fileId,
            filePath: finalFilePath,
            downloadUrl: fileRecord.shareUrl,
        });

    } catch (err) {
        console.error('Error merging chunks:', err);
        res.status(500).json({ message: 'Internal server error' });
    }
};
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

export const cancelUpload = async (req, res) => {
    const { fileId } = req.body;
    console.log("cancel upload for fileId: ", fileId);

    if (!fileId) {
        return res.status(400).json({ error: 'fileId is required' });
    }
    
    const chunkDir = path.join(UPLOAD_DIR, fileId);

    try {
        // Use fs.stat to check existence instead of fs.access with a callback
        await prm.stat(chunkDir); // ✅ Checks if directory exists

        // Remove the chunk directory and its contents
        await prm.rm(chunkDir, { recursive: true, force: true });
        await File.findOneAndDelete({fileId:fileId});
        return res.status(200).json({ message: 'Upload canceled and chunks deleted' });
    } catch (err) {
        console.error('Error cancelling upload:', err);
        return res.status(500).json({ error: 'Failed to cancel upload or directory does not exist' });
    }
};


export const deleteFile = async (req, res) => {
	const fileId = req.params.id;
	if(!fileId) return res.status(400).json({ message: 'File not found' });
	const file = await File.findOneAndDelete({fileId});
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
	if(!req.params.id) return res.status(400).json({ message: 'No Id Provided' });
	const file = await File.findOne({ fileId: req.params.id }).populate('userId','_id name');
	if(!file){
		return res.status(404).json({ message: 'File not found' });
	}
	file.downloadCount++;
	await file.save();
	res.json(file);
}
export const tryDecryptFile = async(req,res)=>{
	if(!req.params.id) return res.status(400).json({ message: 'No Id Provided' });
	const{password} = req.query;
	if(!password) return res.status(400).json({ message: 'Password is required' });
	const file = await File.findOne({ fileId: req.params.id });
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
    const{id} = req.params;
	const share = await File.findOne({ fileId: id });
	if(!share){
		return res.status(404).json({ message: 'File not found' });
	}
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
    console.log("fetch all shared files for user id : ",req.user.id)
    const filter = {
        userId:req.user.id
    };
    if(req.query.keyword){
        filter.filename = new RegExp(req.query.keyword, 'i');
    }
	const files = await File.find(filter);
	res.status(200).json({files});
}
export const getRecentUploads = async(req,res)=>{
	const files = await File.find().sort({createdAt:-1}).limit(4);
    res.status(200).json({files});
}

export const downloadChunkFiles = async (req, res) => {
    try {
        const { id, chunkIndex } = req.params;
        console.log(`Downloading chunk ${chunkIndex} for file ${id}`);

        const file = await File.findOne({ fileId: id });
        if (!file) return res.status(404).json({ message: 'File not found' });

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
    } catch (error) {
        console.error('Download chunk error:', error);
        res.status(500).json({ message: 'Internal server error while processing chunk.' });
    }
};

