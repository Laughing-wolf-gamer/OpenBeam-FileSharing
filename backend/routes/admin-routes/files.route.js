import express from "express";
import { protectAdminRoute } from "../../middleware/authentication.Middleware.js";
import { getAllFiles, removeFileById } from "../../controllers/admin-controllers/files.controller.js";

const router = express.Router();


router.use(protectAdminRoute);

router.get('/fetch-all',getAllFiles)
router.delete('/remove-file/:id',removeFileById)


export default router;