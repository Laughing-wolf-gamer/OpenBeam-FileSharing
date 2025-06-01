import express from 'express';
import { getUser, logInUser, registerUser } from '../../controllers/admin-controllers/auth.controller.js';
import { protectAdminRoute, verifyLoginToken } from '../../middleware/authentication.Middleware.js';

const router = express.Router();

router.post('/register',registerUser)
router.post('/login',logInUser)
router.use(protectAdminRoute);
router.get('/get-user',getUser)
export default router;