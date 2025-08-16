import express from 'express';
import { createBrandingPreset, getBrandingPreset } from '../controllers/branding.controller.js';
import { upload } from '../lib/cloudinary.utils.js';

const router = express.Router();

router.post('/preset', upload.fields([
  { name:'logo', maxCount:1 },
  { name:'background', maxCount:1 }
]), createBrandingPreset);

router.get('/preset/:id', getBrandingPreset);

export default router;
