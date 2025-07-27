import express from "express";
import { getLegalSettings, handleCheckHelpFullFaq, updateLegalSettings } from "../controllers/legal.controller.js";

const router = express.Router();


router.patch('/update-legal', updateLegalSettings);
router.post('/set-help-full-faqs', handleCheckHelpFullFaq);
router.get('/full-legal-data', getLegalSettings);

export default router;

