import express from "express";
import { protectAdminRoute } from "../middleware/authentication.Middleware.js";
import { fetchContactForm, fetchContactFormSubmission, submitContactUsByUser, updateContactUsForm, updateSubmission } from "../controllers/contactus.controller.js";

const router = express.Router();


router.get('/contact-form',fetchContactForm);
router.post('/submit-new-form',submitContactUsByUser)



router.use(protectAdminRoute);
router.get('/contact-submission',fetchContactFormSubmission);
router.patch('/update-contact-form',updateContactUsForm);
router.patch('/update-submission/:id',updateSubmission);



export default router;