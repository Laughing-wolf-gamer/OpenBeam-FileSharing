import express from "express";
import { getLegalSettings, handleCheckHelpFullFaq, removeTeamMember, toggleVisibleTeamMember, updateAboutUsTeamMembers, updateLegalSettings } from "../controllers/legal.controller.js";
import { upload } from "../lib/cloudinary.utils.js";
import { uploadImageMiddleware } from "../middleware/processImage.Middleware.js";

const router = express.Router();


router.patch('/update-legal', updateLegalSettings);
router.put('/update-legal/team/visiblity/:id', toggleVisibleTeamMember);
router.delete('/update-legal/team/remove/:id', removeTeamMember);
router.put('/update-legal/team',upload.single('image'),uploadImageMiddleware, updateAboutUsTeamMembers);
router.post('/set-help-full-faqs', handleCheckHelpFullFaq);
router.get('/full-legal-data', getLegalSettings);

export default router;

