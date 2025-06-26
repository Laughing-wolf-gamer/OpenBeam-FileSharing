import mongoose from "mongoose";


const ContactManagementSchema = new mongoose.Schema({
    formFields:[
        {
            name:{type:String,default:'name'},
            label:{type:String,default:"Full Name"},
            type:{type:String,default:"text"},
            placeholder:{type:String,default:"Enter Your Full name"},
            required:{type:Boolean, default:true},
            options:[{type:String,default:[]}],
            visible:{type:Boolean,default:true},
            order:{type:Number,default:1},
        }
    ],
    submissions: [{
        type:mongoose.Schema.Types.ObjectId,
        ref:"ContactSubmission"
    }],
},{timestamps:true});

const ContactManagementModel = mongoose.model("ContactManagement",ContactManagementSchema);

export default ContactManagementModel;