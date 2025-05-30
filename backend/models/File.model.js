// models/File.js
import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema({
    filename: String,
    path: String,
    size: Number,
    uuid: String,
    expiresAt: Date
},{timestamps:true});
const File = mongoose.model('File', fileSchema);

export default File;
