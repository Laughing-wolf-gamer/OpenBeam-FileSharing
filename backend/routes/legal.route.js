import express from "express";
import { getLegalSettings, updateLegalSettings } from "../controllers/legal.controller.js";

const router = express.Router();


router.patch('/update-legal', updateLegalSettings);
router.get('/', getLegalSettings);

export default router;

