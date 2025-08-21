import express from 'express';
import { createBrandingPreset, getBrandingPreset } from '../controllers/branding.controller.js';
import { upload } from '../lib/cloudinary.utils.js';
import { processMultipleImage } from '../middleware/processImage.Middleware.js';
import { verifyLoginToken } from '../middleware/authentication.Middleware.js';

const router = express.Router();

// router.use(verifyLoginToken);
router.post('/preset',upload.array('files', 2), processMultipleImage, createBrandingPreset);
router.get('/preset/:id', getBrandingPreset);

export default router;
