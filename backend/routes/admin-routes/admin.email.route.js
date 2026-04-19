import express from "express";
import { adminSendEmail, deleteEmailBulk, deleteEmailById, fetchAllSentEmails, getEmailById } from "../../controllers/admin-controllers/admin.email.controller.js";
import { protectAdminRoute } from "../../middleware/authentication.Middleware.js";

const router = express.Router();

router.use(protectAdminRoute)

router.post('/send',adminSendEmail);
router.get('/fetch-all',fetchAllSentEmails);
router.get('/get-id/:id',getEmailById);
router.delete('/delete/:id',deleteEmailById);
router.delete('/bulk',deleteEmailBulk);

export default router;