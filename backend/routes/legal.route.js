import express from "express";
import { getLegalSettings, updateLegalSettings } from "../controllers/legal.controller.js";

const router = express.Router();


router.patch('/update-legal', updateLegalSettings);
router.get('/full-legal-data', getLegalSettings);

export default router;

