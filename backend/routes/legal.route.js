import express from "express";
import { getLegalSettings, handleCheckHelpFullFaq, removeTeamMember, toggleVisibleTeamMember, updateAboutUsTeamMembers, updateLegalSettings } from "../controllers/legal.controller.js";
import { protectAdminRoute } from "../middleware/authentication.Middleware.js";
const router = express.Router();

router.get('/full-legal-data', getLegalSettings);
router.post('/set-help-full-faqs', handleCheckHelpFullFaq);
router.use(protectAdminRoute)
router.patch('/update-legal', updateLegalSettings);
router.put('/update-legal/team/visiblity/:id', toggleVisibleTeamMember);
router.delete('/update-legal/team/remove/:id', removeTeamMember);
router.put('/update-legal/team',updateAboutUsTeamMembers);

export default router;

