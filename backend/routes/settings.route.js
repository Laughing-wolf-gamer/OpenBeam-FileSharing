import express from 'express';
import { 
	getFullSettings,
} from '../../controllers/admin-controllers/settings.controller.js';
import { verifyLoginToken } from '../middleware/authentication.Middleware.js';

const router = express.Router();

router.use(verifyLoginToken);


router.get('/',getFullSettings);