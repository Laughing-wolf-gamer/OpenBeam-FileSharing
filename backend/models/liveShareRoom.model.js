import mongoose from "mongoose";


const liveShareRoomSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
	roomId:{
		type: String,
		required: true,
	},
	maxUsers: {
		type: Number,
		required: true,
	},
    isPasswordProtected:{
        type: Boolean,
        default: false,
    },
    maxUsers:{
        type: Number,
    },
    expiresAt: {
        type: Date,
        required: true,
    },
    createdBy:{
        type:String,
        default:''
    },
    joinedUsers:[{type:mongoose.Schema.Types.ObjectId,ref:"User"}],
    totalFilesShared:{
        type: Number,
        default: 0,
    },
},{timestamps: true});


const LiveShareRoom = mongoose.model('LiveShareRoom', liveShareRoomSchema);


export default LiveShareRoom;