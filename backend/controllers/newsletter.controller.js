import NewsletterSubscriber from "../models/newsLetter.model.js";
import mongoose from "mongoose";

export const listSubscribers = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 20));
    const search = (req.query.search || "").trim();
    const status = (req.query.status || "").trim(); // '', 'subscribed', 'unsubscribed'

    const q = {};
    if (search) q.email = { $regex: search, $options: "i" };
    if (status === "subscribed") q.unsubscribed = false;
    if (status === "unsubscribed") q.unsubscribed = true;

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      NewsletterSubscriber.find(q).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      NewsletterSubscriber.countDocuments(q),
    ]);

    return res.status(200).json({
      success: true,
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      items,
    });
  } catch (e) {
    return res.status(500).json({ success: false, message: "Server error", error: e?.message });
  }
};

export const getSubscriber = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Invalid id" });
    const item = await NewsletterSubscriber.findById(id).lean();
    if (!item) return res.status(404).json({ success: false, message: "Not found" });
    return res.status(200).json({ success: true, item });
  } catch (e) {
    return res.status(500).json({ success: false, message: "Server error", error: e?.message });
  }
};

export const createSubscriber = async (req, res) => {
  try {
    const { email, unsubscribed = false } = req.body || {};
    if (!email) return res.status(400).json({ success: false, message: "Email is required" });
    const exists = await NewsletterSubscriber.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ success: false, message: "Email already subscribed" });
    const item = await NewsletterSubscriber.create({ email: email.toLowerCase(), unsubscribed });
    return res.status(201).json({ success: true, item });
  } catch (e) {
    return res.status(500).json({ success: false, message: "Server error", error: e?.message });
  }
};

export const updateSubscriber = async (req, res) => {
  try {
    const { id } = req.params;
    const payload = (({ email, unsubscribed }) => ({ email, unsubscribed }))(req.body || {});
    if (payload.email) payload.email = payload.email.toLowerCase();
    const item = await NewsletterSubscriber.findByIdAndUpdate(id, payload, { new: true });
    if (!item) return res.status(404).json({ success: false, message: "Not found" });
    return res.status(200).json({ success: true, item });
  } catch (e) {
    return res.status(500).json({ success: false, message: "Server error", error: e?.message });
  }
};

export const deleteSubscriber = async (req, res) => {
  try {
    const { id } = req.params;
    const del = await NewsletterSubscriber.findByIdAndDelete(id);
    if (!del) return res.status(404).json({ success: false, message: "Not found" });
    return res.status(200).json({ success: true, message: "Deleted" });
  } catch (e) {
    return res.status(500).json({ success: false, message: "Server error", error: e?.message });
  }
};

export const exportSubscribersCsv = async (req, res) => {
  try {
    const search = (req.query.search || "").trim();
    const status = (req.query.status || "").trim();
    const q = {};
    if (search) q.email = { $regex: search, $options: "i" };
    if (status === "subscribed") q.unsubscribed = false;
    if (status === "unsubscribed") q.unsubscribed = true;

    const rows = await NewsletterSubscriber.find(q).sort({ createdAt: -1 }).lean();
    const header = ["email", "unsubscribed", "createdAt", "updatedAt"];
    const csv = [
      header.join(","),
      ...rows.map(r =>
        [r.email, r.unsubscribed ? "true" : "false", new Date(r.createdAt).toISOString(), new Date(r.updatedAt).toISOString()]
          .map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=\"newsletter-subscribers.csv\"");
    return res.status(200).send(csv);
  } catch (e) {
    return res.status(500).json({ success: false, message: "Server error", error: e?.message });
  }
};