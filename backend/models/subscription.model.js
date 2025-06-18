import mongoose from "mongoose";

const subscriptionOptionsSchema = new mongoose.Schema({
    name:{type: String, required: true ,enum:["free","basic","premium"],default: "free"},
    price: {type: Number,default: 0},
    period:{type:String, required: true, enum:["monthly","yearly"]},
    originalPrice: {type: Number, required: true},
    popular: {type: Boolean, default: false},
    gradient:[
        {type: String, default: "#F9C23C"},
        {type: String, default: "#E84317"},
        {type: String, default: "#C0392B"}
    ],
    icon: {type: String, required: true},
    features:[
        {type: String},
    ],
    limits:{
        storage: {type: Number, default: 0},
        downloadLimit: {type: Number, default: 0},
        uploadLimit: {type: Number, default: 0},
        fileCount: {type: Number, default: 0},
        maximumExpires: {type: Number, default: 0},
    },
    trialPeriodDays: { type: Number, default: 14 },
    isTrial: true,
    isCancelled: false,
    startDate: Date.now(),
    endDate: null,
})
const Subscription = mongoose.model('Subscription', subscriptionOptionsSchema);

export default Subscription;