import Product from "../models/Product.js";
import Store from "../models/Store.js";

const makeSlug = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const createProduct = async (req, res) => {
  try {
    const store = await Store.findOne({ ownerId: req.user._id });
    if (!store) {
      return res.status(400).json({ success: false, message: "Create a store first before adding products" });
    }

    const { title, description, price, category, stock, images, tags } = req.body;
    const baseSlug = makeSlug(title) || "product";
    const slug = `${baseSlug}-${Date.now().toString().slice(-5)}`;

    const product = await Product.create({
      storeId: store._id,
      title,
      slug,
      description,
      price,
      category,
      stock,
      images,
      tags,
    });

    res.status(201).json({ success: true, product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getProducts = async (req, res) => {
  try {
    const { search, category } = req.query;
    const filter = { isActive: true };

    if (category) {
      filter.category = category;
    }

    if (search) {
      filter.title = { $regex: search, $options: "i" };
    }

    const products = await Product.find(filter)
      .populate("storeId", "storeName slug")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: products.length, products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getProductBySlug = async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, isActive: true }).populate(
      "storeId",
      "storeName slug description"
    );

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    res.json({ success: true, product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const store = await Store.findOne({ ownerId: req.user._id });
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    if (!store || product.storeId.toString() !== store._id.toString()) {
      return res.status(403).json({ success: false, message: "Not allowed to update this product" });
    }

    const updated = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.json({ success: true, product: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const store = await Store.findOne({ ownerId: req.user._id });
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    if (!store || product.storeId.toString() !== store._id.toString()) {
      return res.status(403).json({ success: false, message: "Not allowed to delete this product" });
    }

    await product.deleteOne();
    res.json({ success: true, message: "Product deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};