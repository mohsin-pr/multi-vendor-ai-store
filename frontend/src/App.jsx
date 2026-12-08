import { useEffect, useState } from "react";
import api from "./api/axios";
import { useAuth } from "./context/AuthContext";

const getFallbackImage = (product) => {
  const text = `${product?.title || ""} ${product?.category || ""}`.toLowerCase();
  if (
    text.includes("laptop") ||
    text.includes("keyboard") ||
    text.includes("mouse") ||
    text.includes("electronic")
  ) {
    return "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80";
  }
  if (
    text.includes("shampoo") ||
    text.includes("body") ||
    text.includes("skin") ||
    text.includes("bottle") ||
    text.includes("flask")
  ) {
    return "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=900&q=80";
  }
  if (
    text.includes("shoe") ||
    text.includes("watch") ||
    text.includes("cloth") ||
    text.includes("shirt")
  ) {
    return "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80";
  }
  return "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80";
};

export default function App() {
  const { user, login, register, logout } = useAuth();
  const [products, setProducts] = useState([]);
  const [statusMsg, setStatusMsg] = useState("Loading products...");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [showAuth, setShowAuth] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "buyer",
  });
  const [address, setAddress] = useState({
    fullName: "",
    phone: "",
    city: "Karachi",
    addressLine: "",
    country: "Pakistan",
  });
  const [orderNotice, setOrderNotice] = useState("");
  const [orderMsg, setOrderMsg] = useState("");

  // Orders states
  const [myOrders, setMyOrders] = useState([]);
  const [sellerOrders, setSellerOrders] = useState([]);

  // Seller states
  const [storeForm, setStoreForm] = useState({
    storeName: "",
    description: "",
  });
  const [storeMsg, setStoreMsg] = useState("");
  const [productForm, setProductForm] = useState({
    title: "",
    description: "",
    price: "",
    category: "Electronics",
    stock: "10",
    image: "",
  });
  const [productMsg, setProductMsg] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiTags, setAiTags] = useState([]);

  const loadProducts = async () => {
    try {
      const res = await api.get("/products");
      const list = res.data.products || [];
      setProducts(list);
      setStatusMsg(list.length ? "" : "No products found yet");
    } catch (err) {
      setStatusMsg(err.response?.data?.message || "Backend connect nahi ho saka");
    }
  };

  const loadOrders = async (currentUser = user) => {
    if (!currentUser) {
      setMyOrders([]);
      setSellerOrders([]);
      return;
    }
    try {
      const mineRes = await api.get("/orders/my-orders");
      setMyOrders(mineRes.data.orders || []);

      if (currentUser.role === "seller" || currentUser.role === "admin") {
        const sellerRes = await api.get("/orders/seller-orders");
        setSellerOrders(sellerRes.data.orders || []);
      }
    } catch (err) {
      console.error("Orders load error:", err.response?.data?.message || err.message);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    loadOrders(user);
  }, [user]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isRegister) {
        await register(authForm);
      } else {
        await login(authForm.email, authForm.password);
      }
      setShowAuth(false);
      setAuthForm({ name: "", email: "", password: "", role: "buyer" });
    } catch (err) {
      alert(err.response?.data?.message || "Authentication failed");
    }
  };

  const handleCreateStore = async (e) => {
    e.preventDefault();
    setStoreMsg("");
    try {
      const res = await api.post("/stores", storeForm);
      setStoreMsg(`Store created: ${res.data.store?.storeName || storeForm.storeName}`);
      setStoreForm({ storeName: "", description: "" });
    } catch (err) {
      setStoreMsg(err.response?.data?.message || "Store create nahi ho saka");
    }
  };

  const handleGenerateAI = async () => {
    if (!productForm.title.trim()) {
      setProductMsg("Pehle Product Title likhein, phir AI generate karein.");
      return;
    }
    setAiLoading(true);
    setProductMsg("");
    try {
      const res = await api.post("/ai/generate-description", {
        title: productForm.title,
        category: productForm.category,
      });
      setProductForm((prev) => ({
        ...prev,
        description: res.data.description || prev.description,
      }));
      setAiTags(res.data.tags || []);
      setProductMsg(`AI copy ready (${res.data.source || "ai"})`);
    } catch (err) {
      setProductMsg(err.response?.data?.message || "AI generation failed");
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setProductMsg("");
    try {
      const payload = {
        ...productForm,
        price: Number(productForm.price),
        stock: Number(productForm.stock),
        image: productForm.image.trim(),
      };
      const res = await api.post("/products", payload);
      setProductMsg(`Product added: ${res.data.product?.title || productForm.title}`);
      setProductForm({
        title: "",
        description: "",
        price: "",
        category: "Electronics",
        stock: "10",
        image: "",
      });
      setAiTags([]);
      loadProducts();
    } catch (err) {
      setProductMsg(err.response?.data?.message || "Product add nahi ho saka");
    }
  };

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product._id === product._id);
      if (existing) {
        return prev.map((i) =>
          i.product._id === product._id
            ? { ...i, quantity: Math.min(i.quantity + 1, product.stock) }
            : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateCartQty = (productId, delta, maxStock) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product._id !== productId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          return { ...item, quantity: Math.min(nextQty, maxStock) };
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.product._id !== productId));
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    if (!user) {
      setShowAuth(true);
      return;
    }
    try {
      const payload = {
        items: cart.map((c) => ({ productId: c.product._id, quantity: c.quantity })),
        shippingAddress: address,
      };
      const res = await api.post("/orders", payload);
      setOrderNotice(`Order placed! ID: ${res.data.order._id}`);
      setCart([]);
      loadProducts();
      loadOrders(user);
    } catch (err) {
      alert(err.response?.data?.message || "Order failed");
    }
  };

  const handleStatusChange = async (orderId, status) => {
    setOrderMsg("");
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      setOrderMsg(`Order status updated to "${status}"`);
      loadOrders(user);
    } catch (err) {
      setOrderMsg(err.response?.data?.message || "Status update nahi ho saka");
    }
  };

  const categories = ["All", ...new Set(products.map((p) => p.category).filter(Boolean))];

  const filteredProducts = products.filter((item) => {
    const matchesCategory =
      selectedCategory === "All" ||
      item.category?.toLowerCase() === selectedCategory.toLowerCase();
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.title?.toLowerCase().includes(q) ||
      item.description?.toLowerCase().includes(q) ||
      item.category?.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const totalAmount = cart.reduce((sum, c) => sum + c.product.price * c.quantity, 0);
  const featuredProduct = filteredProducts[0] || products[0];

  return (
    <div style={pageStyle}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        html { scroll-behavior: smooth; }
        body { margin: 0; }
        * { box-sizing: border-box; }
        button, input, select, textarea { font-family: inherit; }
        textarea { resize: vertical; }
        h1, h3 { text-wrap: balance; overflow-wrap: anywhere; }
        #catalog { scroll-margin-top: 90px; }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .mv-anim { animation: fadeUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .mv-card {
          animation: fadeUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) backwards;
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }
        .mv-product-grid .mv-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 22px 44px rgba(20, 60, 42, 0.14) !important;
          border-color: #a7c4b1 !important;
        }
        .mv-img { display: block; transition: transform 0.5s ease; }
        .mv-card:hover .mv-img { transform: scale(1.06); }
        .mv-btn {
          justify-content: center;
          transition: transform 0.18s ease, filter 0.2s ease, box-shadow 0.2s ease;
        }
        .mv-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          filter: brightness(1.07);
          box-shadow: 0 8px 20px rgba(20, 60, 42, 0.18);
        }
        .mv-btn:active:not(:disabled) { transform: scale(0.97); }
        .mv-btn:focus-visible, a:focus-visible {
          outline: 3px solid #f4b740;
          outline-offset: 2px;
        }
        .mv-ai-btn:disabled { opacity: 0.65; cursor: wait !important; }
        .mv-input:focus {
          border-color: #1f6b47 !important;
          background-color: #ffffff !important;
          box-shadow: 0 0 0 4px rgba(31, 107, 71, 0.14);
        }
        .mv-hero-grid button.mv-btn {
          background: #f4b740 !important;
          border-color: #f4b740 !important;
          color: #1c1a10 !important;
        }
        .mv-two-col {
          display: grid;
          gap: 20px;
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .mv-product-grid {
          display: grid;
          gap: 24px;
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        .mv-hero-grid {
          display: grid;
          gap: 32px;
          grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
          align-items: center;
        }
        @media (max-width: 960px) {
          .mv-product-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .mv-hero-grid { grid-template-columns: minmax(0, 1fr); }
        }
        @media (max-width: 680px) {
          .mv-two-col,
          .mv-product-grid { grid-template-columns: minmax(0, 1fr); }
          header { position: static !important; }
        }
        @media (prefers-reduced-motion: reduce) {
          html { scroll-behavior: auto; }
          *, *::before, *::after { animation: none !important; transition: none !important; }
        }
      `}</style>

      <div style={{ maxWidth: "1140px", margin: "0 auto", padding: "20px 16px 64px" }}>
        {/* Responsive Header */}
        <header style={headerStyle}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={brandMark} />
            <span style={{ fontWeight: 700, fontSize: "19px", letterSpacing: "-0.02em", color: "#111827" }}>
              Multi-Vendor AI Store
            </span>
          </div>

          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
            <a href="#catalog" style={navLinkStyle}>
              Catalog
            </a>
            <span style={pillBadgeStyle}>
              Bag ({cart.reduce((s, c) => s + c.quantity, 0)})
            </span>
            {user ? (
              <>
                <span style={{ fontSize: "13px", color: "#4b5563" }}>
                  {user.name} · <strong>{user.role}</strong>
                </span>
                <button onClick={logout} className="mv-btn" style={outlinePillBtn}>
                  Logout
                </button>
              </>
            ) : (
              <button onClick={() => setShowAuth(!showAuth)} className="mv-btn" style={darkPillBtn}>
                Login / Register
              </button>
            )}
          </div>
        </header>

        {/* Hero Showcase */}
        <section className="mv-anim mv-hero-grid" style={heroCardStyle}>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: "14px" }}>
            <span style={eyebrowStyle}>CURATED MULTI-VENDOR COLLECTION</span>
            <h1 style={heroTitleStyle}>
              {featuredProduct ? featuredProduct.title : "Built for everyday commerce."}
            </h1>
            <p style={heroSubtitleStyle}>
              {featuredProduct
                ? featuredProduct.description
                : "Discover quality products from independent sellers with clean search, instant cart controls, and smooth order tracking."}
            </p>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "6px" }}>
              {featuredProduct && featuredProduct.stock > 0 && (
                <button
                  type="button"
                  onClick={() => addToCart(featuredProduct)}
                  className="mv-btn"
                  style={olivePillBtn}
                >
                  Shop {featuredProduct.title.split(" ").slice(0, 2).join(" ")} — ${featuredProduct.price}
                </button>
              )}
              <a href="#catalog" className="mv-btn" style={outlinePillBtn}>
                Explore Catalog ↘
              </a>
            </div>
          </div>

          <div style={heroVisualBox}>
            <img
              src={featuredProduct?.image || getFallbackImage(featuredProduct)}
              alt={featuredProduct?.title || "Featured product"}
              onError={(e) => {
                e.currentTarget.src = getFallbackImage(featuredProduct);
              }}
              className="mv-img"
              style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "16px" }}
            />
          </div>
        </section>

        {/* Auth Card */}
        {showAuth && (
          <form onSubmit={handleAuthSubmit} className="mv-card" style={{ ...surfaceCardStyle, marginBottom: "24px" }}>
            <h3 style={sectionTitleStyle}>{isRegister ? "Create Account" : "Welcome Back"}</h3>
            {isRegister && (
              <div className="mv-two-col">
                <input
                  placeholder="Full Name"
                  value={authForm.name}
                  onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                  required
                  className="mv-input"
                  style={cleanInputStyle}
                />
                <select
                  value={authForm.role}
                  onChange={(e) => setAuthForm({ ...authForm, role: e.target.value })}
                  className="mv-input"
                  style={cleanInputStyle}
                >
                  <option value="buyer">Buyer</option>
                  <option value="seller">Seller</option>
                </select>
              </div>
            )}
            <div className="mv-two-col">
              <input
                type="email"
                placeholder="Email"
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                required
                className="mv-input"
                style={cleanInputStyle}
              />
              <input
                type="password"
                placeholder="Password"
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                required
                className="mv-input"
                style={cleanInputStyle}
              />
            </div>
            <div style={{ display: "flex", gap: "10px", marginTop: "14px", flexWrap: "wrap" }}>
              <button type="submit" className="mv-btn" style={darkPillBtn}>
                {isRegister ? "Register" : "Login"}
              </button>
              <button
                type="button"
                onClick={() => setIsRegister(!isRegister)}
                className="mv-btn"
                style={outlinePillBtn}
              >
                {isRegister ? "Already have an account? Login" : "Need an account? Register"}
              </button>
            </div>
          </form>
        )}

        {/* Seller Forms */}
        {user?.role === "seller" && (
          <div className="mv-two-col" style={{ marginBottom: "28px" }}>
            <form onSubmit={handleCreateStore} className="mv-card" style={surfaceCardStyle}>
              <h3 style={sectionTitleStyle}>Create Seller Store</h3>
              <input
                placeholder="Store Name"
                value={storeForm.storeName}
                onChange={(e) => setStoreForm({ ...storeForm, storeName: e.target.value })}
                required
                className="mv-input"
                style={cleanInputStyle}
              />
              <textarea
                placeholder="Store Description"
                value={storeForm.description}
                onChange={(e) => setStoreForm({ ...storeForm, description: e.target.value })}
                required
                rows={3}
                className="mv-input"
                style={cleanInputStyle}
              />
              <button type="submit" className="mv-btn" style={{ ...darkPillBtn, marginTop: "12px" }}>
                Save Store
              </button>
              {storeMsg && <p style={{ marginTop: "10px", color: "#2d4739", fontSize: "14px" }}>{storeMsg}</p>}
            </form>

            <form onSubmit={handleCreateProduct} className="mv-card" style={surfaceCardStyle}>
              <h3 style={sectionTitleStyle}>Add New Product</h3>
              <input
                placeholder="Product Title (e.g. Alpine Flask, Wireless Keyboard)"
                value={productForm.title}
                onChange={(e) => setProductForm({ ...productForm, title: e.target.value })}
                required
                className="mv-input"
                style={cleanInputStyle}
              />
              <textarea
                placeholder="Product Description"
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                required
                rows={2}
                className="mv-input"
                style={cleanInputStyle}
              />
              <div className="mv-two-col" style={{ gap: "10px" }}>
                <input
                  type="number"
                  placeholder="Price ($)"
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  required
                  className="mv-input"
                  style={cleanInputStyle}
                />
                <input
                  type="number"
                  placeholder="Stock"
                  value={productForm.stock}
                  onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                  required
                  className="mv-input"
                  style={cleanInputStyle}
                />
              </div>
              <div className="mv-two-col" style={{ gap: "10px" }}>
                <input
                  placeholder="Category"
                  value={productForm.category}
                  onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  required
                  className="mv-input"
                  style={cleanInputStyle}
                />
                <input
                  placeholder="Image URL (optional)"
                  value={productForm.image}
                  onChange={(e) => setProductForm({ ...productForm, image: e.target.value })}
                  className="mv-input"
                  style={cleanInputStyle}
                />
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "14px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={handleGenerateAI}
                  disabled={aiLoading}
                  className="mv-btn mv-ai-btn"
                  style={aiSoftBtn}
                >
                  {aiLoading ? "Generating..." : "✨ Generate with AI"}
                </button>
                <button type="submit" className="mv-btn" style={olivePillBtn}>
                  Publish Product
                </button>
              </div>

              {aiTags.length > 0 && (
                <p style={{ marginTop: "10px", fontSize: "12px", color: "#4b5563" }}>
                  AI Tags: {aiTags.map((t) => `#${t}`).join(" ")}
                </p>
              )}
              {productMsg && <p style={{ marginTop: "8px", color: "#2d4739", fontSize: "14px" }}>{productMsg}</p>}
            </form>
          </div>
        )}

        {/* Notifications */}
        {orderNotice && (
          <div className="mv-anim" style={{ background: "#e8f3ec", color: "#1d3b2b", padding: "14px 18px", borderRadius: "14px", marginBottom: "18px", border: "1px solid #c3dccb" }}>
            {orderNotice}
          </div>
        )}
        {orderMsg && (
          <div className="mv-anim" style={{ background: "#eef2ff", color: "#1e3a8a", padding: "12px 16px", borderRadius: "14px", marginBottom: "16px", border: "1px solid #c7d2fe" }}>
            {orderMsg}
          </div>
        )}
        {statusMsg && <p style={{ color: "#4b5563", marginBottom: "14px" }}>{statusMsg}</p>}

        {/* Search & Category Filter */}
        <div id="catalog" style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "22px" }}>
          <input
            placeholder="Search products by title, category, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="mv-input"
            style={{ ...cleanInputStyle, flex: "1 1 280px", marginTop: "0", background: "#ffffff" }}
          />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="mv-input"
            style={{ ...cleanInputStyle, width: "auto", minWidth: "170px", marginTop: "0", background: "#ffffff" }}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Product Grid */}
        {!statusMsg && filteredProducts.length === 0 ? (
          <div style={surfaceCardStyle}>
            <p style={{ color: "#6b7280", margin: 0 }}>
              Is search ya category mein koi product nahi mila.
            </p>
          </div>
        ) : (
          <div className="mv-product-grid">
            {filteredProducts.map((item) => {
              const imgSrc = item.image || getFallbackImage(item);
              return (
                <div key={item._id} className="mv-card" style={productCardStyle}>
                  <div style={productImageWrap}>
                    <img
                      src={imgSrc}
                      alt={item.title}
                      onError={(e) => {
                        e.currentTarget.src = getFallbackImage(item);
                      }}
                      className="mv-img"
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  </div>
                  <div style={{ padding: "18px", display: "flex", flexDirection: "column", flex: 1 }}>
                    <span style={categoryTagStyle}>{item.category}</span>
                    <h3 style={{ margin: "6px 0", fontSize: "18px", color: "#111827" }}>{item.title}</h3>
                    <p style={{ color: "#6b7280", fontSize: "14px", lineHeight: 1.5, marginBottom: "16px", flex: 1 }}>
                      {item.description}
                    </p>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                      <strong style={{ fontSize: "18px", color: "#111827" }}>${item.price}</strong>
                      <span style={{ fontSize: "12px", color: "#6b7280" }}>Stock: {item.stock}</span>
                    </div>
                    <button
                      onClick={() => addToCart(item)}
                      disabled={item.stock < 1}
                      className="mv-btn"
                      style={{
                        ...(item.stock > 0 ? darkPillBtn : disabledPillBtn),
                        width: "100%",
                      }}
                    >
                      {item.stock > 0 ? "Add to Cart" : "Out of Stock"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Cart & Checkout */}
        {cart.length > 0 && (
          <form onSubmit={placeOrder} className="mv-card" style={{ ...surfaceCardStyle, marginTop: "32px" }}>
            <h3 style={sectionTitleStyle}>Checkout · ${totalAmount}</h3>
            {cart.map((c) => (
              <div
                key={c.product._id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  padding: "10px 0",
                  borderBottom: "1px solid #e5e7eb",
                  flexWrap: "wrap",
                }}
              >
                <span style={{ fontSize: "14px", color: "#1f2937", fontWeight: 500 }}>
                  {c.product.title} — ${c.product.price * c.quantity}
                </span>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <button
                    type="button"
                    onClick={() => updateCartQty(c.product._id, -1, c.product.stock)}
                    className="mv-btn"
                    style={{ ...outlinePillBtn, padding: "5px 12px" }}
                  >
                    -
                  </button>
                  <span style={{ minWidth: "24px", textAlign: "center", fontWeight: 600 }}>{c.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(c.product._id, 1, c.product.stock)}
                    className="mv-btn"
                    style={{ ...outlinePillBtn, padding: "5px 12px" }}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromCart(c.product._id)}
                    className="mv-btn"
                    style={{ ...outlinePillBtn, padding: "5px 12px", color: "#b91c1c", borderColor: "#fecaca" }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}

            <div className="mv-two-col" style={{ gap: "10px", marginTop: "14px" }}>
              <input
                placeholder="Full Name"
                value={address.fullName}
                onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                required
                className="mv-input"
                style={cleanInputStyle}
              />
              <input
                placeholder="Phone"
                value={address.phone}
                onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                required
                className="mv-input"
                style={cleanInputStyle}
              />
              <input
                placeholder="City"
                value={address.city}
                onChange={(e) => setAddress({ ...address, city: e.target.value })}
                required
                className="mv-input"
                style={cleanInputStyle}
              />
              <input
                placeholder="Address Line"
                value={address.addressLine}
                onChange={(e) => setAddress({ ...address, addressLine: e.target.value })}
                required
                className="mv-input"
                style={cleanInputStyle}
              />
            </div>
            <button type="submit" className="mv-btn" style={{ ...olivePillBtn, marginTop: "14px" }}>
              Place Order
            </button>
          </form>
        )}

        {/* Orders Section */}
        {user && (
          <div className="mv-two-col" style={{ marginTop: "28px" }}>
            <div className="mv-card" style={surfaceCardStyle}>
              <h3 style={sectionTitleStyle}>My Orders ({myOrders.length})</h3>
              {myOrders.length === 0 ? (
                <p style={{ color: "#6b7280", marginTop: "8px", fontSize: "14px" }}>
                  Abhi koi order nahi kiya.
                </p>
              ) : (
                myOrders.map((ord) => (
                  <div
                    key={ord._id}
                    style={{ borderTop: "1px solid #e5e7eb", paddingTop: "12px", marginTop: "12px" }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <strong>${ord.totalAmount}</strong>
                      <span style={{ color: "#3d5a45", fontWeight: 600, textTransform: "capitalize" }}>
                        {ord.status}
                      </span>
                    </div>
                    <p style={{ fontSize: "12px", color: "#6b7280", marginTop: "2px" }}>ID: {ord._id}</p>
                    {(ord.items || []).map((it, idx) => (
                      <p key={idx} style={{ fontSize: "13px", color: "#374151", marginTop: "4px" }}>
                        • {it.title} × {it.quantity} (${it.priceAtPurchase})
                      </p>
                    ))}
                  </div>
                ))
              )}
            </div>

            {(user.role === "seller" || user.role === "admin") && (
              <div className="mv-card" style={surfaceCardStyle}>
                <h3 style={sectionTitleStyle}>Seller Orders ({sellerOrders.length})</h3>
                {sellerOrders.length === 0 ? (
                  <p style={{ color: "#6b7280", marginTop: "8px", fontSize: "14px" }}>
                    Abhi koi seller order nahi aaya.
                  </p>
                ) : (
                  sellerOrders.map((ord) => (
                    <div
                      key={ord._id}
                      style={{ borderTop: "1px solid #e5e7eb", paddingTop: "12px", marginTop: "12px" }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <strong>${ord.totalAmount}</strong>
                        <select
                          value={ord.status}
                          onChange={(e) => handleStatusChange(ord._id, e.target.value)}
                          className="mv-input"
                          style={{ ...cleanInputStyle, width: "auto", marginTop: "0", padding: "6px 12px" }}
                        >
                          <option value="pending">pending</option>
                          <option value="confirmed">confirmed</option>
                          <option value="shipped">shipped</option>
                          <option value="delivered">delivered</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </div>
                      <p style={{ fontSize: "12px", color: "#6b7280", marginTop: "6px" }}>
                        Customer: {ord.shippingAddress?.fullName || "Buyer"} ({ord.shippingAddress?.city || ""})
                      </p>
                      {(ord.items || []).map((it, idx) => (
                        <p key={idx} style={{ fontSize: "13px", color: "#374151", marginTop: "4px" }}>
                          • {it.title} × {it.quantity}
                        </p>
                      ))}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const pageStyle = {
  minHeight: "100vh",
  background: "radial-gradient(900px 500px at 100% 0%, #e3f0e6 0%, transparent 70%), #f6f7f4",
  color: "#111827",
  fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', sans-serif",
};

const headerStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "14px",
  flexWrap: "wrap",
  position: "sticky",
  top: "10px",
  zIndex: 20,
  padding: "12px 18px",
  marginBottom: "24px",
  background: "rgba(255, 255, 255, 0.85)",
  backdropFilter: "blur(14px)",
  border: "1px solid #e3e8e2",
  borderRadius: "18px",
  boxShadow: "0 8px 24px rgba(20, 60, 42, 0.07)",
};

const brandMark = {
  width: "26px",
  height: "26px",
  borderRadius: "9px",
  background: "linear-gradient(135deg, #2f8f5b, #14432e)",
  boxShadow: "inset 0 0 0 6px rgba(255, 255, 255, 0.18)",
  display: "inline-block",
};

const navLinkStyle = {
  fontSize: "14px",
  color: "#374151",
  textDecoration: "none",
  fontWeight: 500,
  padding: "4px 6px",
};

const pillBadgeStyle = {
  fontSize: "13px",
  fontWeight: 700,
  color: "#14432e",
  background: "#e6f2e9",
  border: "1px solid #c5ddcc",
  padding: "7px 14px",
  borderRadius: "999px",
};

const heroCardStyle = {
  background: "radial-gradient(600px 320px at 100% 0%, rgba(244, 183, 64, 0.22), transparent 70%), linear-gradient(135deg, #14432e 0%, #0c2a1d 100%)",
  borderRadius: "28px",
  padding: "clamp(22px, 4.5vw, 44px)",
  marginBottom: "32px",
  boxShadow: "0 24px 50px rgba(12, 42, 29, 0.22)",
};

const heroVisualBox = {
  height: "clamp(230px, 34vw, 340px)",
  width: "100%",
  borderRadius: "20px",
  overflow: "hidden",
  background: "#1d4a35",
  border: "6px solid rgba(255, 255, 255, 0.12)",
  boxShadow: "0 20px 40px rgba(0, 0, 0, 0.3)",
};

const eyebrowStyle = {
  alignSelf: "flex-start",
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "0.1em",
  color: "#ffd47a",
  background: "rgba(255, 255, 255, 0.09)",
  border: "1px solid rgba(255, 255, 255, 0.16)",
  padding: "7px 12px",
  borderRadius: "999px",
};

const heroTitleStyle = {
  fontSize: "clamp(30px, 4.6vw, 50px)",
  fontWeight: 800,
  lineHeight: 1.1,
  letterSpacing: "-0.03em",
  margin: 0,
  color: "#ffffff",
};

const heroSubtitleStyle = {
  fontSize: "16px",
  lineHeight: 1.65,
  color: "#cfe0d5",
  margin: 0,
  maxWidth: "48ch",
};

const surfaceCardStyle = {
  background: "#ffffff",
  border: "1px solid #e3e8e2",
  borderRadius: "22px",
  padding: "clamp(18px, 3vw, 26px)",
  boxShadow: "0 10px 30px rgba(20, 60, 42, 0.06)",
};

const productCardStyle = {
  background: "#ffffff",
  border: "1px solid #e3e8e2",
  borderRadius: "22px",
  overflow: "hidden",
  display: "flex",
  flexDirection: "column",
  boxShadow: "0 6px 20px rgba(20, 60, 42, 0.05)",
};

const productImageWrap = {
  height: "220px",
  width: "100%",
  overflow: "hidden",
  background: "#eef1ec",
};

const categoryTagStyle = {
  alignSelf: "flex-start",
  fontSize: "10px",
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  color: "#1f6b47",
  background: "#e9f4ec",
  padding: "5px 10px",
  borderRadius: "999px",
};

const sectionTitleStyle = {
  margin: "0 0 12px",
  fontSize: "19px",
  fontWeight: 800,
  letterSpacing: "-0.02em",
  color: "#111827",
};

const cleanInputStyle = {
  width: "100%",
  padding: "12px 15px",
  marginTop: "10px",
  borderRadius: "12px",
  border: "1px solid #d5ddd5",
  background: "#f8faf7",
  color: "#111827",
  fontSize: "14px",
  outline: "none",
  boxSizing: "border-box",
  transition: "border-color 0.2s ease, box-shadow 0.2s ease",
};

const darkPillBtn = {
  background: "#111827",
  color: "#ffffff",
  border: "1px solid #111827",
  padding: "10px 18px",
  borderRadius: "999px",
  cursor: "pointer",
  fontWeight: 600,
  fontSize: "14px",
};

const olivePillBtn = {
  background: "#1f6b47",
  color: "#ffffff",
  border: "1px solid #1f6b47",
  padding: "10px 20px",
  borderRadius: "999px",
  cursor: "pointer",
  fontWeight: 600,
  fontSize: "14px",
};

const aiSoftBtn = {
  background: "#eef4f0",
  color: "#243b2b",
  border: "1px solid #b7cebf",
  padding: "10px 18px",
  borderRadius: "999px",
  cursor: "pointer",
  fontWeight: 600,
  fontSize: "14px",
};

const outlinePillBtn = {
  background: "#ffffff",
  color: "#111827",
  border: "1px solid #d1d5db",
  padding: "10px 18px",
  borderRadius: "999px",
  cursor: "pointer",
  fontWeight: 600,
  fontSize: "14px",
  textDecoration: "none",
  display: "inline-flex",
  alignItems: "center",
};

const disabledPillBtn = {
  background: "#e5e7eb",
  color: "#6b7280",
  border: "1px solid #d1d5db",
  padding: "10px 18px",
  borderRadius: "999px",
  cursor: "not-allowed",
  fontWeight: 600,
  fontSize: "14px",
};    