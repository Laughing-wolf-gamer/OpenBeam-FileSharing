import express from 'express';
import { createBrandingPreset, deleteAllBrandingPresets, deleteBrandingPreset, deleteBulkBrandingPresets, fetchAllBranding, getBrandingPreset } from '../controllers/branding.controller.js';
import { upload } from '../lib/cloudinary.utils.js';
import { processMultipleImage } from '../middleware/processImage.Middleware.js';
import { protectAdminRoute, verifyLoginToken } from '../middleware/authentication.Middleware.js';

const router = express.Router();

router.post('/preset',verifyLoginToken,upload.array('files', 2), processMultipleImage, createBrandingPreset);
router.get('/preset/:id',verifyLoginToken, getBrandingPreset);

router.use(protectAdminRoute);
router.get('/admin/fetch-all',fetchAllBranding);
router.get('/admin/fetch/:id',getBrandingPreset);
router.delete('/admin/delete/:id', deleteBrandingPreset);
router.delete('/admin/delete-all', deleteAllBrandingPresets);
router.delete('/admin/delete-bulk', deleteBulkBrandingPresets);


export default router;
