import express from 'express';
import { getUser, logInUser, registerUser } from '../../controllers/admin-controllers/auth.controller.js';
import { protectAdminRoute, verifyLoginToken } from '../../middleware/authentication.Middleware.js';

const router = express.Router();

router.post('/login',logInUser)
router.use(verifyLoginToken);
router.get('/get-user',protectAdminRoute,getUser)
export default router;