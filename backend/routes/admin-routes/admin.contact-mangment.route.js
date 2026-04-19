

import express from "express";
import { protectAdminRoute } from "../../middleware/authentication.Middleware.js";
import { fetchContactForm, fetchContactFormSubmission, updateContactUsForm, updateSubmission } from "../../controllers/contact-managment.controller.js";
const router = express.Router();

router.use(protectAdminRoute);
router.get('/contact-form',fetchContactForm);
router.get('/contact-submission',fetchContactFormSubmission);
router.patch('/update-contact-form',updateContactUsForm);
router.patch('/update-submission/:id',updateSubmission);

export default router;