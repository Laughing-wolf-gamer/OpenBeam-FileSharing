import express from "express";
import { protectAdminRoute } from "../middleware/authentication.Middleware.js";
import { fetchContactForm, fetchContactFormSubmission, submitContactUsByUser, updateContactUsForm, updateSubmission } from "../controllers/contact-managment.controller.js";

const router = express.Router();
router.post('/submit-new-form',submitContactUsByUser)
router.get('/contact-form',fetchContactForm);
export default router;