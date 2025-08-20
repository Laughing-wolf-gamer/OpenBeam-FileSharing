import express from 'express';
import { getHomePageContent, updateHomePageContent } from '../controllers/homePage.controller.js';
import { protectAdminRoute } from '../middleware/authentication.Middleware.js';

const router = express.Router();
router.get('/', getHomePageContent);
router.patch('/update-home-page',protectAdminRoute,updateHomePageContent);

export default router;