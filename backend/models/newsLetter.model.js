import mongoose from "mongoose";

const NewsletterSubscriberSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    unsubscribed: { type: Boolean, default: false }
},{timestamps: true });

const NewsletterSubscriber = mongoose.model("NewsletterSubscriber", NewsletterSubscriberSchema);
export default NewsletterSubscriber;