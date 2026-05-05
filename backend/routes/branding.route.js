import express from 'express';
import { applyBrandingPresetToFile, createBrandingPreset, deleteAllBrandingPresets, deleteBrandingPreset, deleteBulkBrandingPresets, fetchAllBranding, fetchAllFilesBrandingPresets, getBrandingPreset } from '../controllers/branding.controller.js';
import { processMultipleImage } from '../middleware/processImage.Middleware.js';
import { protectAdminRoute, verifyLoginToken } from '../middleware/authentication.Middleware.js';
import multer from 'multer';
import { createLimiter } from '../lib/other.utils.js';
const upload = multer({ storage: multer.memoryStorage() });
function validatePagination(req, res, next) {
    const page = req.query.page;
    const limit = req.query.limit;
    if (page && isNaN(parseInt(page))) return res.status(400).json({ success:false, message:'Invalid page' });
    if (limit && isNaN(parseInt(limit))) return res.status(400).json({ success:false, message:'Invalid limit' });
    next();
}

function validateIdsArray(req, res, next) {
    if (req.path.includes('/delete-bulk')) {
        const { ids } = req.body;
        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ success:false, message:'Invalid request: ids must be a non-empty array' });
        }
    }
    next();
}

const router = express.Router();

router.post(
    '/preset',
    verifyLoginToken,
    upload.array('files', 2),
    processMultipleImage,
    createBrandingPreset
);

const brandingPresets = createLimiter({
	windowMs: 60 * 1000,
	max: 50
});
const applyPresetLimiter = createLimiter({
	windowMs: 60 * 1000,
	max: 30
});
router.get('/preset',brandingPresets,verifyLoginToken, fetchAllFilesBrandingPresets);
router.post("/preset/apply/:fileId",applyPresetLimiter,verifyLoginToken, applyBrandingPresetToFile);
router.get('/preset/:id', getBrandingPreset);

router.use(protectAdminRoute);

router.get('/admin/fetch-all', validatePagination, fetchAllBranding);
router.get('/admin/fetch/:id', getBrandingPreset);
router.delete('/admin/delete/:id', deleteBrandingPreset);
router.delete('/admin/delete-all', deleteAllBrandingPresets);
router.delete('/admin/delete-bulk', validateIdsArray, deleteBulkBrandingPresets);

export default router;
