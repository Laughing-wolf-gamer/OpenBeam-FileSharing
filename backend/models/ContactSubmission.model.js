import mongoose from "mongoose";

const submissionSchema = new mongoose.Schema({
    submittedAt: { type: Date, default: Date.now },
    userId:{type:mongoose.Schema.Types.ObjectId,ref:'User'},
    status: {
        type: String,
        enum: ['new', 'in-progress', 'resolved', 'closed'],
        default: 'new'
    },
    priority: {
        type: String,
        enum: ['low', 'urgent', 'medium'],
        default: 'low'
    },
    data: {
        type: mongoose.Schema.Types.Mixed,
        required:true,
    },
    notes: {
        type: String
    },
    assignedTo: {
        type: String
    }
}, {timestamps:true}); // optional: prevent _id for each item

const ContactSubmission = mongoose.model("ContactSubmission",submissionSchema);
export default ContactSubmission;