import mongoose from "mongoose";


const liveShareRoomSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    isPasswordProtected:{
        type: Boolean,
        default: false,
    },
    maxUsers:{
        type: Number,
    },
    fileName: {
        type: String,
        required: true,
    },
    expiresAt: {
        type: Date,
        required: true,
    },
    createdBy:{
        type:String,
        default:''
    },
    joinedUsers:[{
        type:String,
        default:''
    }],
    totalFilesShared:{
        type: Number,
        default: 0,
    },
},{timestamps: true});


const LiveShareRoom = mongoose.model('LiveShareRoom', liveShareRoomSchema);


export default LiveShareRoom;