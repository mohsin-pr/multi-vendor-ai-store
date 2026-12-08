import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Store from "../models/Store.js";

export const createOrder = async (req, res) => {
  try {
    const { items, shippingAddress, currency } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "Order items are required" });
    }

    let totalAmount = 0;
    const preparedItems = [];

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product || !product.isActive) {
        return res.status(404).json({ success: false, message: "Product not found" });
      }

      const qty = Number(item.quantity) || 1;
      if (product.stock < qty) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.title}`,
        });
      }

      totalAmount += product.price * qty;
      preparedItems.push({
        productId: product._id,
        storeId: product.storeId,
        title: product.title,
        priceAtPurchase: product.price,
        quantity: qty,
      });

      product.stock -= qty;
      await product.save();
    }

    const order = await Order.create({
      buyerId: req.user._id,
      items: preparedItems,
      totalAmount,
      currency: currency || "USD",
      shippingAddress,
    });

    res.status(201).json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ buyerId: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getSellerOrders = async (req, res) => {
  try {
    const store = await Store.findOne({ ownerId: req.user._id });
    if (!store) {
      return res.status(404).json({ success: false, message: "Store not found" });
    }

    const orders = await Order.find({ "items.storeId": store._id }).sort({ createdAt: -1 });
    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid order status" });
    }

    const store = await Store.findOne({ ownerId: req.user._id });
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const hasSellerItem =
      store && order.items.some((item) => item.storeId.toString() === store._id.toString());

    if (!hasSellerItem && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Not allowed to update this order" });
    }

    order.status = status;
    await order.save();

    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};