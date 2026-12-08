import express from "express";
import {
  createOrder,
  getMyOrders,
  getSellerOrders,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createOrder);
router.get("/my-orders", protect, getMyOrders);
router.get("/seller-orders", protect, authorizeRoles("seller", "admin"), getSellerOrders);
router.patch("/:id/status", protect, authorizeRoles("seller", "admin"), updateOrderStatus);

export default router;