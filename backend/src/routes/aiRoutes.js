import express from "express";
import { generateProductCopy } from "../controllers/aiController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post(
  "/generate-description",
  protect,
  authorizeRoles("seller", "admin"),
  generateProductCopy
);

export default router;