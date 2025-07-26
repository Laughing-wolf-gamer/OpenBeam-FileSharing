import express from "express";
import { logFrontend } from "../../controllers/utils-controllers/frontend.utils.controller.js";

const router = express.Router();


router.post('/log-client-error',logFrontend)


export default router;