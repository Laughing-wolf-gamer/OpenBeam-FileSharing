import express from 'express';
import { getHomePageContent, updateHomePageContent } from '../controllers/homePage.controller.js';
import { protectAdminRoute } from '../middleware/authentication.Middleware.js';

const router = express.Router();


router.patch('/update-home-page',protectAdminRoute, updateHomePageContent);
router.get('/', getHomePageContent);

export default router;