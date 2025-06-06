import mongoose from 'mongoose';
const dropPageSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true, // One drop page per user
    },
    dropId: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        match: /^[a-z0-9_-]{3,30}$/  // Clean URLs like "johndoe", "my-agency"
    },
    title: {
        type: String,
        default: "Send me your files"
    },
    description: {
        type: String,
        default: ""
    },
    isActive: {
        type: Boolean,
        default: true
    },
    allowAnonymousUploads: {
        type: Boolean,
        default: true
    },
    maxUploadSizeMB: {
        type: Number,
        default: 2048 // 2 GB default limit
    },
    passwordProtected: {
        type: Boolean,
        default: false
    },
    passwordHash: {
        type: String,
        default: ""
    },
    branding: {
        logoUrl: String,
        primaryColor: {
        type: String,
        default: '#4f46e5'
        },
        backgroundImage: String
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const DropPage = mongoose.model('DropPage', dropPageSchema);

export default DropPage;
