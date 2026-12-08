import express from "express";
import { createStore, getMyStore } from "../controllers/storeController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, authorizeRoles("seller", "admin"), createStore);
router.get("/my-store", protect, authorizeRoles("seller", "admin"), getMyStore);

export default router;