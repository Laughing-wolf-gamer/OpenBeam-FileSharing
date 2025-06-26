import express from "express";
import { protectAdminRoute } from "../middleware/authentication.Middleware.js";
import { fetchContactForm, fetchContactFormSubmission, submitContactUsByUser, updateContactUsForm, updateSubmission } from "../controllers/contactus.controller.js";

const router = express.Router();


router.get('/contact-form',protectAdminRoute,fetchContactForm);
router.get('/contact-submission',protectAdminRoute,fetchContactFormSubmission);
router.patch('/update-contact-form',protectAdminRoute,updateContactUsForm);
router.patch('/update-submission/:id',protectAdminRoute,updateSubmission);


router.post('/submit-new-form',submitContactUsByUser)

export default router;