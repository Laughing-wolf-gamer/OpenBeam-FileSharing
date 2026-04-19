import { Router } from "express";
import {
  listSubscribers,
  getSubscriber,
  createSubscriber,
  updateSubscriber,
  deleteSubscriber,
  exportSubscribersCsv,
} from "../../controllers/newsletter.controller.js";
import { protectAdminRoute } from "../../middleware/authentication.Middleware.js";

const router = Router();
router.use(protectAdminRoute)
router.get("/",  listSubscribers);
router.get("/export", exportSubscribersCsv);
router.get("/:id", getSubscriber);
router.post("/", createSubscriber);
router.put("/:id", updateSubscriber);
router.delete("/:id", deleteSubscriber);

export default router;