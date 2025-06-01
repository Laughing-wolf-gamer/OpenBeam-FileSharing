import express from 'express';
import { getUser, logInUser, registerUser, updatePassword, updateUser } from '../controllers/auth.controller.js';
import { verifyLoginToken } from '../middleware/authentication.Middleware.js';

const router = express.Router();

router.post('/register',registerUser);
router.post('/login',logInUser);
router.use(verifyLoginToken);
router.get('/get-user',getUser);

router.put('/update-user',updateUser);
router.put('/update-password',updatePassword)
export default router;