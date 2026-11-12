import express from "express";
import { protectAdminRoute } from '../../middleware/authentication.Middleware.js';
import { deleteFilesBackup, getFilesBackup } from "../../controllers/admin-controllers/admin.files_backup.controller.js";

const router = express.Router();
router.use(protectAdminRoute);


router.get("/backup", getFilesBackup);
router.delete("/backup/remove", deleteFilesBackup);

export default router;
