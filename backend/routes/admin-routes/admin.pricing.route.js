import express from "express";
import { protectAdminRoute } from "../../middleware/authentication.Middleware.js";
import {
  getAllPlans,
  createPlan,
  updatePlan,
  deletePlan,
  updateVisibility,
  updateOrder,
  setPlanFeatures,
  setPlanLimitations,
} from "../../controllers/admin-controllers/admin.pricing.controller.js";

const router = express.Router();

router.use(protectAdminRoute);

router.get('/', getAllPlans);
router.post('/', createPlan);
router.put('/:id', updatePlan);
router.delete('/:id', deletePlan);
router.patch('/:id/visibility', updateVisibility);
router.patch('/order', updateOrder);
router.patch('/:id/features', setPlanFeatures);
router.patch('/:id/limitations', setPlanLimitations);

export default router;