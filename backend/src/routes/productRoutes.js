import express from "express";
import {
  createProduct,
  getProducts,
  getProductBySlug,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", getProducts);
router.get("/:slug", getProductBySlug);
router.post("/", protect, authorizeRoles("seller", "admin"), createProduct);
router.patch("/:id", protect, authorizeRoles("seller", "admin"), updateProduct);
router.delete("/:id", protect, authorizeRoles("seller", "admin"), deleteProduct);

export default router;