import mongoose from "mongoose";

const subscriptionOptionsSchema = new mongoose.Schema({
    plan: { type: String, required: true },
    price: { type: Number, required: true },
    isTrial: { type: Boolean, default: false },
    isCancelled: { type: Boolean, default: false },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date },
    tier:{type: String, enum:["free","basic","premium"], default: "free"  },
    status:{ type: String,enum:["active","inactive"], default: "active" },
})
const Subscription = mongoose.model('Subscription', subscriptionOptionsSchema);

export default Subscription;