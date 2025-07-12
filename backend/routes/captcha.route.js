import express from "express";
import { getCaptcha, validateCaptcha } from "../controllers/captcha.controller.js";
const router = express.Router();


router.get('/get-captcha',getCaptcha)
router.post('/verify-captcha',validateCaptcha)

export default router;