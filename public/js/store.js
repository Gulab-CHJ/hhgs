

// (() => {
//   "use strict";

//   const PRODUCTS_API = "/market/api/products";
//   const SHOP_STATUS_API = "/market/api/shop-status";
//   const CHECKOUT_CREATE_API = "/market/api/checkout/create";
//   const CHECKOUT_VERIFY_API = "/market/api/checkout/verify";
//   const CART_STORAGE_KEY = "gsMarketCartV1";

//   const $ = id => document.getElementById(id);

//   const state = {
//     products: [],
//     cart: readCart(),
//     category: "all",
//     search: "",
//     checkoutBusy: false,

//     shop: {
//       shopOpen: false,
//       radiusKm: 2,
//       latitude: null,
//       longitude: null
//     },

//     // Manual Map Location
//     manualLocation: null,
//     map: null,
//     mapCircle: null
// };

//   // =====================================
//   // CART STORAGE
//   // =====================================

//   function readCart() {
//     try {
//       const saved = JSON.parse(
//         localStorage.getItem(CART_STORAGE_KEY) || "[]"
//       );

//       if (!Array.isArray(saved)) return [];

//       return saved
//         .filter(item =>
//           item &&
//           typeof item.id === "string" &&
//           Number(item.quantity) > 0
//         )
//         .map(item => ({
//           id: item.id,
//           name: String(item.name || "Product"),
//           price: Math.max(0, Number(item.price) || 0),
//           quantity: Math.max(
//             1,
//             Math.floor(Number(item.quantity) || 1)
//           )
//         }));
//     } catch {
//       return [];
//     }
//   }

//   function saveCart() {
//     try {
//       localStorage.setItem(
//         CART_STORAGE_KEY,
//         JSON.stringify(state.cart)
//       );
//     } catch (error) {
//       console.error("Cart storage error:", error);
//     }
//   }

//   // =====================================
//   // HELPERS
//   // =====================================

//   function money(value) {
//     const amount = Number(value);

//     return "₹" + (
//       Number.isFinite(amount) ? amount : 0
//     ).toLocaleString("en-IN", {
//       maximumFractionDigits: 2
//     });
//   }

//   function escapeHTML(value) {
//     return String(value ?? "").replace(/[&<>"']/g, char => ({
//       "&": "&amp;",
//       "<": "&lt;",
//       ">": "&gt;",
//       '"': "&quot;",
//       "'": "&#39;"
//     })[char]);
//   }

//   function productId(product) {
//     return String(
//       product._id ||
//       product.id ||
//       product.productId ||
//       ""
//     );
//   }

//   function productName(product) {
//     return String(
//       product.name ||
//       product.title ||
//       product.productName ||
//       "Product"
//     );
//   }

//   function productPrice(product) {
//     return Math.max(0, Number(
//       product.price ??
//       product.salePrice ??
//       product.sellingPrice ??
//       0
//     ) || 0);
//   }

//   function oldPrice(product) {
//     return Math.max(0, Number(
//       product.oldPrice ??
//       product.mrp ??
//       product.originalPrice ??
//       0
//     ) || 0);
//   }

//   function productCategory(product) {
//     return String(
//       product.category ||
//       product.categoryName ||
//       "Other"
//     ).trim();
//   }

//   function productImage(product) {
//     return String(
//       product.imageUrl ||
//       product.image ||
//       product.imageURL ||
//       product.photo ||
//       product.thumbnail ||
//       ""
//     ).trim();
//   }

//   function productStock(product) {
//     if (product.stock != null) {
//       return Math.max(0, Number(product.stock) || 0);
//     }

//     if (product.quantity != null) {
//       return Math.max(0, Number(product.quantity) || 0);
//     }

//     return Infinity;
//   }

//   function cartQuantity() {
//     return state.cart.reduce(
//       (sum, item) => sum + item.quantity,
//       0
//     );
//   }

//   function cartSubtotal() {
//     return state.cart.reduce(
//       (sum, item) => sum + item.price * item.quantity,
//       0
//     );
//   }

//   // =====================================
//   // SHOP STATUS + SHOP LOCATION
//   // =====================================
// async function loadShopStatus() {
//   try {
//     const response = await fetch(SHOP_STATUS_API, {
//       headers: { Accept: "application/json" },
//       cache: "no-store"
//     });

//     const data = await response.json();

//     if (!response.ok || !data.success) {
//       throw new Error(data.message || "Shop status नहीं मिला।");
//     }

//     state.shop = {
//       shopOpen: data.shopOpen === true,

//       radiusKm: Number(data.radiusKm) > 0
//         ? Number(data.radiusKm)
//         : 2,

//       latitude: data.shopLatitude != null &&
//   data.shopLatitude !== ""
//   ? Number(data.shopLatitude)
//   : null,

// longitude: data.shopLongitude != null &&
//   data.shopLongitude !== ""
//   ? Number(data.shopLongitude)
//   : null
//     };

//     const statusElement = $("shopStatus");

//     if (statusElement) {
//       statusElement.textContent = state.shop.shopOpen
//         ? "● Shop Open"
//         : "● Shop Closed";

//       statusElement.classList.toggle(
//         "shop-open",
//         state.shop.shopOpen
//       );

//       statusElement.classList.toggle(
//         "shop-closed",
//         !state.shop.shopOpen
//       );
//     }

//   } catch (error) {
//     console.error("Shop status error:", error);
//   }
// }

//   // =====================================
//   // GOOGLE MAPS DIRECTIONS
//   // =====================================

//   function getShopMapsUrl() {
//     const lat = state.shop.latitude;
//     const lon = state.shop.longitude;

//     if (
//       !Number.isFinite(lat) ||
//       !Number.isFinite(lon) ||
//       lat < -90 ||
//       lat > 90 ||
//       lon < -180 ||
//       lon > 180
//     ) {
//       return "";
//     }

//     return (
//       "https://www.google.com/maps/dir/?api=1" +
//       "&destination=" + encodeURIComponent(`${lat},${lon}`) +
//       "&travelmode=driving"
//     );
//   }

//   // =====================================
//   // DELIVERY AREA OUTSIDE SCREEN
//   // =====================================

//   function showOutsideDeliveryArea(data = {}) {
//     let overlay = $("deliveryAreaOverlay");

//     if (!overlay) {
//       overlay = document.createElement("div");
//       overlay.id = "deliveryAreaOverlay";
//       document.body.appendChild(overlay);
//     }

//     const distance = Number(data.distanceKm);
//     const radius = Number(data.radiusKm) > 0
//       ? Number(data.radiusKm)
//       : state.shop.radiusKm;

//     const distanceText = Number.isFinite(distance)
//       ? distance.toFixed(2)
//       : "--";

//     const mapsUrl = getShopMapsUrl();

//     overlay.innerHTML = `
//       <div class="delivery-area-backdrop">
//         <section class="delivery-area-card"
//           role="dialog"
//           aria-modal="true"
//           aria-labelledby="deliveryAreaTitle">

//           <div class="delivery-area-icon">📍</div>

//           <div class="delivery-area-label">
//             DELIVERY AREA से बाहर
//           </div>

//           <h2 id="deliveryAreaTitle">
//             अभी Delivery उपलब्ध नहीं है
//           </h2>

//           <div class="delivery-distance">
//             ${escapeHTML(distanceText)} KM
//           </div>

//           <p class="delivery-area-description">
//             आपकी location दुकान से
//             <strong>${escapeHTML(distanceText)} KM</strong>
//             दूर है।
//           </p>

//           <div class="delivery-area-info">
//             <span>अभी केवल</span>
//             <strong>${escapeHTML(radius)} KM</strong>
//             <span>के अंदर ही delivery उपलब्ध है।</span>
//           </div>

//           ${
//             mapsUrl
//               ? `
//                 <a class="delivery-map-button"
//                    href="${escapeHTML(mapsUrl)}"
//                    target="_blank"
//                    rel="noopener noreferrer">
//                   <span>📍</span>
//                   Go to Location
//                 </a>
//               `
//               : `
//                 <p class="delivery-map-unavailable">
//                   दुकान की Google Maps location अभी उपलब्ध नहीं है।
//                 </p>
//               `
//           }

//           <button type="button"
//             class="delivery-close-button"
//             id="closeDeliveryArea">
//             वापस Shopping करें
//           </button>

//           <p class="delivery-area-footer">
//             GS Market · Local Delivery Service
//           </p>

//         </section>
//       </div>
//     `;

//     overlay.style.display = "block";
//     document.body.style.overflow = "hidden";

//     $("closeDeliveryArea")?.addEventListener("click", () => {
//       overlay.style.display = "none";
//       document.body.style.overflow = "";
//     });
//   }

//   function hideOutsideDeliveryArea() {
//     const overlay = $("deliveryAreaOverlay");

//     if (overlay) {
//       overlay.style.display = "none";
//     }

//     document.body.style.overflow = "";
//   }

//   // =====================================
//   // DELIVERY AREA SCREEN CSS
//   // =====================================

//   function addDeliveryAreaStyles() {
//     if ($("deliveryAreaStyles")) return;

//     const style = document.createElement("style");
//     style.id = "deliveryAreaStyles";

//     style.textContent = `
//       #deliveryAreaOverlay {
//         display: none;
//         position: fixed;
//         inset: 0;
//         z-index: 999999;
//       }

//       .delivery-area-backdrop {
//         position: fixed;
//         inset: 0;
//         background: rgba(15, 23, 42, .76);
//         display: flex;
//         align-items: center;
//         justify-content: center;
//         padding: 18px;
//         overflow-y: auto;
//       }

//       .delivery-area-card {
//         width: 100%;
//         max-width: 420px;
//         background: #fff;
//         border-radius: 24px;
//         padding: 28px 22px;
//         text-align: center;
//         box-shadow: 0 25px 80px rgba(0,0,0,.25);
//         animation: deliveryPop .25s ease;
//       }

//       @keyframes deliveryPop {
//         from {
//           opacity: 0;
//           transform: translateY(15px) scale(.97);
//         }
//         to {
//           opacity: 1;
//           transform: translateY(0) scale(1);
//         }
//       }

//       .delivery-area-icon {
//         width: 76px;
//         height: 76px;
//         margin: 0 auto 15px;
//         border-radius: 50%;
//         background: #fff1f2;
//         display: grid;
//         place-items: center;
//         font-size: 36px;
//       }

//       .delivery-area-label {
//         display: inline-block;
//         background: #fff1f2;
//         color: #dc2626;
//         padding: 7px 13px;
//         border-radius: 30px;
//         font-size: 11px;
//         font-weight: 800;
//         letter-spacing: .6px;
//       }

//       .delivery-area-card h2 {
//         color: #111827;
//         font-size: 22px;
//         line-height: 1.35;
//         margin: 17px 0 12px;
//       }

//       .delivery-distance {
//         font-size: 38px;
//         font-weight: 900;
//         color: #dc2626;
//         margin: 12px 0;
//       }

//       .delivery-area-description {
//         color: #4b5563;
//         font-size: 14px;
//         line-height: 1.7;
//         margin: 10px 0;
//       }

//       .delivery-area-info {
//         display: flex;
//         flex-wrap: wrap;
//         align-items: center;
//         justify-content: center;
//         gap: 5px;
//         background: #f8fafc;
//         border: 1px solid #e5e7eb;
//         border-radius: 13px;
//         padding: 14px 10px;
//         margin: 18px 0;
//         color: #475569;
//         font-size: 13px;
//       }

//       .delivery-area-info strong {
//         color: #111827;
//         font-size: 17px;
//       }

//       .delivery-map-button {
//         display: flex;
//         align-items: center;
//         justify-content: center;
//         gap: 9px;
//         width: 100%;
//         min-height: 52px;
//         border-radius: 13px;
//         background: #4f46e5;
//         color: #fff !important;
//         text-decoration: none !important;
//         font-size: 16px;
//         font-weight: 800;
//         margin-top: 15px;
//       }

//       .delivery-map-button:active {
//         transform: scale(.98);
//       }

//       .delivery-close-button {
//         width: 100%;
//         min-height: 48px;
//         border: 1px solid #e5e7eb;
//         border-radius: 13px;
//         background: #fff;
//         color: #374151;
//         font-size: 14px;
//         font-weight: 700;
//         margin-top: 11px;
//         cursor: pointer;
//       }

//       .delivery-map-unavailable {
//         color: #b45309;
//         font-size: 13px;
//       }

//       .delivery-area-footer {
//         font-size: 11px;
//         color: #9ca3af;
//         margin: 19px 0 0;
//       }

//       @media(max-width:380px) {
//         .delivery-area-card {
//           padding: 23px 16px;
//         }

//         .delivery-area-card h2 {
//           font-size: 19px;
//         }

//         .delivery-distance {
//           font-size: 33px;
//         }
//       }
//     `;

//     document.head.appendChild(style);
//   }

//   // =====================================
//   // CATEGORIES
//   // =====================================

//   function renderCategories() {
//     const categories = [
//       ...new Set(state.products.map(productCategory))
//     ].filter(Boolean).sort((a, b) => a.localeCompare(b));

//     const nav = $("sideCategories");
//     const select = $("categoryFilter");

//     const icons = {
//       mobiles: "▣",
//       electronics: "⌨",
//       fashion: "👕",
//       footwear: "👟",
//       home: "⌂",
//       grocery: "🛍️",
//       beauty: "✦"
//     };

//     if (nav) {
//       nav.innerHTML = `
//         <button type="button"
//           class="category-item ${state.category === "all" ? "active" : ""}"
//           data-category="all">
//           <span class="category-icon">▦</span>
//           <span>All Items</span>
//         </button>

//         ${categories.map(category => `
//           <button type="button"
//             class="category-item ${
//               state.category === category ? "active" : ""
//             }"
//             data-category="${escapeHTML(category)}">
//             <span class="category-icon">${
//               icons[category.toLowerCase()] || "◈"
//             }</span>
//             <span>${escapeHTML(category)}</span>
//           </button>
//         `).join("")}
//       `;
//     }

//     if (select) {
//       select.innerHTML = `
//         <option value="all">All Categories</option>
//         ${categories.map(category => `
//           <option value="${escapeHTML(category)}">
//             ${escapeHTML(category)}
//           </option>
//         `).join("")}
//       `;

//       select.value = categories.includes(state.category)
//         ? state.category
//         : "all";
//     }
//   }

//   // =====================================
//   // FILTER PRODUCTS
//   // =====================================

//   function visibleProducts() {
//     const query = state.search.toLowerCase();

//     return state.products.filter(product => {
//       const matchesCategory =
//         state.category === "all" ||
//         productCategory(product) === state.category;

//       const searchableText = [
//         productName(product),
//         productCategory(product),
//         product.brand || "",
//         product.description || ""
//       ].join(" ").toLowerCase();

//       return matchesCategory &&
//         searchableText.includes(query);
//     });
//   }

//   // =====================================
//   // RENDER PRODUCTS
//   // =====================================

//   function renderProducts() {
//     const grid = $("productGrid");
//     const message = $("storeMessage");

//     if (!grid) return;

//     const filtered = visibleProducts();

//     if (!filtered.length) {
//       grid.innerHTML = "";

//       if (message) {
//         message.textContent = state.products.length
//           ? "कोई matching product नहीं मिला।"
//           : "अभी कोई product उपलब्ध नहीं है।";
//       }

//       return;
//     }

//     if (message) {
//       message.textContent =
//         `${filtered.length} products उपलब्ध हैं।`;
//     }

//     grid.innerHTML = filtered.map(product => {
//       const id = productId(product);
//       const name = productName(product);
//       const price = productPrice(product);
//       const mrp = oldPrice(product);
//       const image = productImage(product);
//       const stock = productStock(product);

//       const rating = Number(
//         product.rating ||
//         product.averageRating ||
//         0
//       );

//       const discount = mrp > price && mrp > 0
//         ? Math.round((1 - price / mrp) * 100)
//         : 0;

//       const inStock = stock > 0;

//       return `
//         <article class="product-card"
//           data-product-card="${escapeHTML(id)}">

//           <div class="product-media">
//             ${
//               discount > 0
//                 ? `<span class="discount-badge">${discount}% OFF</span>`
//                 : ""
//             }

//             ${
//               image
//                 ? `
//                   <img
//                     class="product-card-image"
//                     src="${escapeHTML(image)}"
//                     alt="${escapeHTML(name)}"
//                     loading="lazy"
//                     onerror="this.style.display='none'">
//                 `
//                 : `<div class="product-placeholder">🛍️</div>`
//             }
//           </div>

//           <div class="product-card-body">
//             <div class="product-meta">
//               <span>${escapeHTML(productCategory(product))}</span>
//               ${
//                 rating > 0
//                   ? `<span class="product-rating">★ ${rating.toFixed(1)}</span>`
//                   : ""
//               }
//             </div>

//             <h3>${escapeHTML(name)}</h3>

//             ${
//               product.description
//                 ? `<p class="product-description">
//                     ${escapeHTML(product.description)}
//                   </p>`
//                 : ""
//             }

//             <div class="product-card-bottom">
//               <div>
//                 <div class="product-price">${money(price)}</div>
//                 ${
//                   mrp > price
//                     ? `<span class="product-old-price">${money(mrp)}</span>`
//                     : ""
//                 }
//               </div>

//               <button
//                 class="add-to-cart"
//                 type="button"
//                 data-add-product="${escapeHTML(id)}"
//                 ${!id || !inStock ? "disabled" : ""}>
//                 ${!inStock ? "Out of Stock" : "🛒 Add"}
//               </button>
//             </div>

//             <div class="product-stock">
//               ${inStock ? "● In Stock" : "● Out of Stock"}
//             </div>
//           </div>
//         </article>
//       `;
//     }).join("");
//   }

//   // =====================================
//   // CART ANIMATION
//   // =====================================

//   function animateProductToCart(button) {
//     const card = button.closest(".product-card");

//     const source =
//       card?.querySelector(".product-media img") ||
//       card?.querySelector(".product-placeholder");

//     const cartTarget =
//       $("bottomViewCart") ||
//       $("openCart");

//     if (!source || !cartTarget) return;

//     const start = source.getBoundingClientRect();
//     const end = cartTarget.getBoundingClientRect();

//     if (!start.width || !end.width) return;

//     const flying = source.cloneNode(true);

//     flying.classList.add("gs-flying-product");

//     Object.assign(flying.style, {
//       position: "fixed",
//       left: `${start.left + start.width / 2}px`,
//       top: `${start.top + start.height / 2}px`,
//       width: `${start.width}px`,
//       height: `${start.height}px`,
//       objectFit: "contain",
//       borderRadius: "12px",
//       zIndex: "999999",
//       pointerEvents: "none",
//       margin: "0",
//       transform: "translate(-50%, -50%) scale(1)",
//       transition: "all 650ms ease"
//     });

//     document.body.appendChild(flying);
//     flying.getBoundingClientRect();

//     requestAnimationFrame(() => {
//       const target = cartTarget.getBoundingClientRect();

//       flying.style.left =
//         `${target.left + target.width / 2}px`;

//       flying.style.top =
//         `${target.top + target.height / 2}px`;

//       flying.style.width = "18px";
//       flying.style.height = "18px";
//       flying.style.opacity = "0.2";
//       flying.style.transform =
//         "translate(-50%, -50%) scale(.2)";
//     });

//     window.setTimeout(() => flying.remove(), 750);
//   }

//   // =====================================
//   // RENDER CART
//   // =====================================
// function renderCart() {
//     const count = cartQuantity();
//     const subtotal = cartSubtotal();

//     // HHGS23 DELIVERY CHARGE
//     // ₹1–₹98 = ₹20
//     // ₹99 या अधिक = FREE
//     const deliveryCharge =
//   subtotal > 0 && subtotal < 100 ? 20 : 0;

//     const total = subtotal + deliveryCharge;

//     if ($("cartCount")) {
//       $("cartCount").textContent = String(count);
//     }

//     if ($("cartSubtotal")) {
//       $("cartSubtotal").textContent = money(subtotal);
//     }

//     if ($("cartDelivery")) {
//       $("cartDelivery").textContent =
//         deliveryCharge > 0
//           ? money(deliveryCharge)
//           : "FREE";
//     }

//     if ($("cartTotal")) {
//       $("cartTotal").textContent = money(total);
//     }

//     const bottomBar = $("bottomCartBar");

//     if (bottomBar) {
//       bottomBar.classList.toggle("has-items", count > 0);
//       bottomBar.setAttribute(
//         "aria-hidden",
//         count > 0 ? "false" : "true"
//       );
//     }

//     if ($("bottomCartStatus")) {
//       $("bottomCartStatus").textContent = count
//         ? `${count} ITEM${count === 1 ? "" : "S"} IN CART`
//         : "CART IS EMPTY";
//     }

//     if ($("bottomCartTotal")) {
//         $("bottomCartTotal").textContent = money(subtotal);
//       }

//     const container = $("cartItems");

//     if (container) {
//       if (!state.cart.length) {
//         container.innerHTML = `
//           <div class="cart-empty">
//             <div style="font-size:45px">🛒</div>
//             <h3>Your cart is empty</h3>
//             <p>अपनी पसंद के products जोड़ें।</p>
//           </div>
//         `;
//       } else {
//         container.innerHTML = state.cart.map(item => `
//           <div class="cart-item">
//             <div>
//               <h4>${escapeHTML(item.name)}</h4>
//               <div class="cart-item-price">
//                 ${money(item.price)} each
//               </div>

//               <div class="quantity-controls">
//                 <button type="button"
//                   data-quantity-change="-1"
//                   data-quantity-id="${escapeHTML(item.id)}">−</button>

//                 <strong>${item.quantity}</strong>

//                 <button type="button"
//                   data-quantity-change="1"
//                   data-quantity-id="${escapeHTML(item.id)}">+</button>

//                 <button type="button"
//                   data-remove-item="${escapeHTML(item.id)}">
//                   Remove
//                 </button>
//               </div>
//             </div>

//             <strong>
//               ${money(item.price * item.quantity)}
//             </strong>
//           </div>
//         `).join("");
//       }
//     }

//     saveCart();
// }

//   // =====================================
//   // ADD PRODUCT
//   // =====================================

//   function addProduct(id) {
//     const product = state.products.find(
//       item => productId(item) === id
//     );

//     if (!product) return false;

//     const stock = productStock(product);
//     const existing = state.cart.find(item => item.id === id);
//     const nextQuantity = (existing?.quantity || 0) + 1;

//     if (nextQuantity > stock) {
//       alert("इस product का पर्याप्त stock उपलब्ध नहीं है।");
//       return false;
//     }

//     if (existing) {
//       existing.quantity = nextQuantity;
//       existing.name = productName(product);
//       existing.price = productPrice(product);
//     } else {
//       state.cart.push({
//         id,
//         name: productName(product),
//         price: productPrice(product),
//         quantity: 1
//       });
//     }

//     renderCart();
//     return true;
//   }

//   function changeQuantity(id, amount) {
//     const item = state.cart.find(entry => entry.id === id);
//     if (!item) return;

//     const nextQuantity = item.quantity + amount;

//     if (nextQuantity <= 0) {
//       state.cart = state.cart.filter(entry => entry.id !== id);
//       renderCart();
//       return;
//     }

//     const product = state.products.find(
//       entry => productId(entry) === id
//     );

//     if (product && nextQuantity > productStock(product)) {
//       alert("उपलब्ध stock से अधिक quantity नहीं जोड़ सकते।");
//       return;
//     }

//     item.quantity = nextQuantity;
//     renderCart();
//   }

//   // =====================================
//   // CART DRAWER
//   // =====================================

//   function openCart() {
//     $("cartDrawer")?.classList.add("open", "is-open");
//     $("cartOverlay")?.classList.add("visible", "is-visible");
//     $("cartDrawer")?.setAttribute("aria-hidden", "false");

//     document.body.style.overflow = "hidden";
//   }

//   function closeCart() {
//     $("cartDrawer")?.classList.remove("open", "is-open");
//     $("cartOverlay")?.classList.remove("visible", "is-visible");
//     $("cartDrawer")?.setAttribute("aria-hidden", "true");

//     document.body.style.overflow = "";
//   }

//   // =====================================
//   // LOAD PRODUCTS
//   // =====================================

// async function loadProducts() {
//     const message = $("storeMessage");
//     const grid = $("productGrid");

//     if (message) {
//         message.textContent = "Products load हो रहे हैं…";
//     }

//     try {
//         const response = await fetch(PRODUCTS_API, {
//             method: "GET",
//             cache: "no-store",
//             headers: {
//                 "Accept": "application/json",
//                 "Cache-Control": "no-cache"
//             }
//         });

//         if (!response.ok) {
//             throw new Error(
//                 `Products API error: HTTP ${response.status}`
//             );
//         }

//         const result = await response.json();

//         const products = Array.isArray(result)
//             ? result
//             : Array.isArray(result.products)
//                 ? result.products
//                 : Array.isArray(result.data)
//                     ? result.data
//                     : Array.isArray(result.items)
//                         ? result.items
//                         : null;

//         if (!products) {
//             throw new Error("Products की list नहीं मिली।");
//         }

//         state.products = products;

//         renderCategories();
//         renderProducts();
//         renderCart();

//     } catch (error) {
//         console.error("GS Market products error:", error);

//         if (message) {
//             message.textContent =
//                 "Products load नहीं हुए। Backend API जाँचें।";
//         }

//         if (grid) grid.innerHTML = "";
//     }
// }


//   // =====================================
//   // GPS LOCATION
//   // =====================================

//   function getCustomerGPS() {
//     return new Promise((resolve, reject) => {
//       if (!navigator.geolocation) {
//         return reject(
//           new Error("आपका browser GPS support नहीं करता।")
//         );
//       }

//       if (!window.isSecureContext) {
//         return reject(
//           new Error("GPS के लिए HTTPS वेबसाइट जरूरी है।")
//         );
//       }

//       navigator.geolocation.getCurrentPosition(
//         position => {
//           const latitude = position.coords.latitude;
//           const longitude = position.coords.longitude;

//           if (
//             !Number.isFinite(latitude) ||
//             !Number.isFinite(longitude) ||
//             latitude < -90 ||
//             latitude > 90 ||
//             longitude < -180 ||
//             longitude > 180
//           ) {
//             return reject(
//               new Error("GPS coordinates सही नहीं मिले।")
//             );
//           }

//           resolve({
//             latitude,
//             longitude,
//             accuracy: position.coords.accuracy
//           });
//         },

//         error => {
//           let message;

//           switch (error.code) {
//             case 1:
//               message =
//                 "Order करने के लिए अपनी GPS location Allow करें।";
//               break;

//             case 2:
//               message =
//                 "आपकी GPS location उपलब्ध नहीं है। Location चालू करें।";
//               break;

//             case 3:
//               message =
//                 "GPS location मिलने में समय लग रहा है। दोबारा कोशिश करें।";
//               break;

//             default:
//               message = "GPS location नहीं मिल सकी।";
//           }

//           reject(new Error(message));
//         },

//         {
//           enableHighAccuracy: true,
//           timeout: 20000,
//           maximumAge: 0
//         }
//       );
//     });
//   }






// // =====================================
// // MANUAL MAP LOCATION PICKER
// // =====================================

// function addManualMapStyles() {
//   if ($("manualMapStyles")) return;

//   const style = document.createElement("style");
//   style.id = "manualMapStyles";

//   style.textContent = `
//     #manualMapModal {
//       box-sizing:border-box;
//     }

//     #manualMapModal * {
//       box-sizing:border-box;
//     }

//     #customerMap {
//       z-index:1;
//     }

//     .leaflet-container {
//       font-family:inherit;
//     }
//   `;

//   document.head.appendChild(style);
// }

// function openManualMap() {
//   if (!window.L) {
//     showCheckoutMessage("Map load नहीं हुआ। दोबारा कोशिश करें।");
//     return;
//   }

//   if (
//     !Number.isFinite(state.shop.latitude) ||
//     !Number.isFinite(state.shop.longitude)
//   ) {
//     showCheckoutMessage("दुकान की Map Location उपलब्ध नहीं है।");
//     return;
//   }

//   const modal = $("manualMapModal");
//   modal.style.display = "block";
//   document.body.style.overflow = "hidden";

//   if (!state.map) {
//     const shopLat = state.shop.latitude;
//     const shopLon = state.shop.longitude;
//     const radius = state.shop.radiusKm * 1000;

//     const initialLocation = state.manualLocation || {
//       latitude: shopLat,
//       longitude: shopLon
//     };

//     state.map = L.map("customerMap", {
//       zoomControl: true
//     }).setView(
//       [initialLocation.latitude, initialLocation.longitude],
//       15
//     );

//     L.tileLayer(
//       "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
//       {
//         maxZoom: 19,
//         attribution: "&copy; OpenStreetMap"
//       }
//     ).addTo(state.map);

//     // SHOP MARKER
//     L.marker([shopLat, shopLon])
//       .addTo(state.map)
//       .bindPopup("🏪 GS Market Shop");

//     // GREEN DELIVERY RADIUS
//     state.mapCircle = L.circle(
//       [shopLat, shopLon],
//       {
//         radius,
//         color: "#16a34a",
//         weight: 2,
//         fillColor: "#22c55e",
//         fillOpacity: 0.18
//       }
//     ).addTo(state.map);

//     state.map.on("moveend", updateMapDistance);
//   }

//   setTimeout(() => {
//     state.map.invalidateSize();
//     updateMapDistance();
//   }, 250);
// }

// function updateMapDistance() {
//   if (!state.map) return;

//   const center = state.map.getCenter();

//   const shopPoint = L.latLng(
//     state.shop.latitude,
//     state.shop.longitude
//   );

//   const distanceKm =
//     shopPoint.distanceTo(center) / 1000;

//   const inside =
//     distanceKm <= state.shop.radiusKm;

//   const info = $("mapDistanceInfo");

//   info.style.color = inside ? "#15803d" : "#dc2626";

//   info.textContent = inside
//     ? `✓ Delivery उपलब्ध है · ${distanceKm.toFixed(2)} KM`
//     : `✕ ${distanceKm.toFixed(2)} KM · Delivery Area से बाहर`;

//   $("confirmMapLocation").disabled = !inside;

//   $("confirmMapLocation").style.opacity =
//     inside ? "1" : ".5";
// }

// function confirmManualMapLocation() {
//   if (!state.map) return;

//   const center = state.map.getCenter();

//   const distanceKm =
//     L.latLng(
//       state.shop.latitude,
//       state.shop.longitude
//     ).distanceTo(center) / 1000;

//   if (distanceKm > state.shop.radiusKm) {
//     showCheckoutMessage(
//       "कृपया दुकान के 2 KM के अंदर की लोकेशन चुनें।"
//     );
//     return;
//   }

//   state.manualLocation = {
//     latitude: center.lat,
//     longitude: center.lng
//   };

//   $("selectedMapLocation").textContent =
//     `✓ Map Location चुनी गई · ${distanceKm.toFixed(2)} KM`;

//   $("manualMapModal").style.display = "none";
//   document.body.style.overflow = "";

//   showCheckoutMessage(
//     "आपकी Delivery Location सफलतापूर्वक चुन ली गई है।"
//   );
// }

// const manualMapButton = $("openManualMap");

// if (manualMapButton) {
//   manualMapButton.addEventListener("click", function (event) {
//     event.preventDefault();

//     console.log("Manual Map Button Clicked");

//     try {
//       openManualMap();
//     } catch (error) {
//       console.error("Manual Map Error:", error);
//       showCheckoutMessage(error.message);
//     }
//   });
// }

// $("closeManualMap")?.addEventListener("click", () => {
//   $("manualMapModal").style.display = "none";
//   document.body.style.overflow = "";
// });

// $("confirmMapLocation")?.addEventListener(
//   "click",
//   confirmManualMapLocation
// );

// addManualMapStyles();





//   // =====================================
//   // CHECKOUT MESSAGE
//   // =====================================

//   function showCheckoutMessage(message) {
//     const element = $("checkoutMessage");

//     if (element) {
//       element.textContent = message;
//     } else {
//       alert(message);
//     }
//   }

//   // =====================================
//   // CHECKOUT
//   // =====================================

//   $("checkoutForm")?.addEventListener(
//     "submit",
//     async event => {
//       event.preventDefault();

//       if (state.checkoutBusy) return;

//       const form = $("checkoutForm");
//       const payButton = $("payButton");

//       const setBusy = (busy, text) => {
//         state.checkoutBusy = busy;

//         if (payButton) {
//           payButton.disabled = busy;
//           payButton.textContent = text;
//         }
//       };

//       if (!state.cart.length) {
//         showCheckoutMessage("पहले cart में product जोड़ें।");
//         return;
//       }

//       const customer = {
//         name: $("customerName")?.value.trim() || "",
//         phone: $("customerPhone")?.value.trim() || "",
//         address: $("customerAddress")?.value.trim() || ""
//       };

//       if (
//         !customer.name ||
//         !customer.phone ||
//         !customer.address
//       ) {
//         showCheckoutMessage(
//           "कृपया नाम, मोबाइल नंबर और पूरा पता भरें।"
//         );
//         return;
//       }

//       const phone = customer.phone.replace(/\D/g, "");

//       if (!/^\d{10}$/.test(phone)) {
//         showCheckoutMessage(
//           "कृपया 10 अंकों का सही मोबाइल नंबर भरें।"
//         );
//         return;
//       }

//       if (typeof window.Razorpay !== "function") {
//         showCheckoutMessage(
//           "Razorpay Checkout load नहीं हुआ।"
//         );
//         return;
//       }

//       setBusy(true, "GPS location प्राप्त हो रही है...");
//       showCheckoutMessage(
//         "कृपया GPS permission Allow करें..."
//       );

//       try {
//         // STEP 1: CUSTOMER GPS
//         let gps;

// if (state.manualLocation) {
//   gps = {
//     latitude: state.manualLocation.latitude,
//     longitude: state.manualLocation.longitude
//   };
// } else {
//   gps = await getCustomerGPS();
// }

//         console.log("GS Market GPS:", {
//           latitude: gps.latitude,
//           longitude: gps.longitude,
//           accuracy: gps.accuracy
//         });

//         // STEP 2: CART ITEMS
//         const items = state.cart.map(item => ({
//           productId: item.id,
//           quantity: item.quantity
//         }));

//         setBusy(true, "Order बनाया जा रहा है...");

//         // STEP 3: CREATE ORDER
//         const createResponse = await fetch(
//           CHECKOUT_CREATE_API,
//           {
//             method: "POST",
//             credentials: "include",
//             headers: {
//               "Content-Type": "application/json",
//               "Accept": "application/json"
//             },
//             body: JSON.stringify({
//               customer,
//               items,
//               latitude: gps.latitude,
//               longitude: gps.longitude,
//               location: {
//                 latitude: gps.latitude,
//                 longitude: gps.longitude
//               }
//             })
//           }
//         );

//         const orderData = await createResponse.json();

//         // DELIVERY AREA OUTSIDE
//         if (
//           createResponse.status === 403 &&
//           orderData.code === "OUTSIDE_DELIVERY_RADIUS"
//         ) {
//           setBusy(false, "Pay Now");
//           showOutsideDeliveryArea(orderData);
//           return;
//         }

//         if (!createResponse.ok || !orderData.success) {
//           throw new Error(
//             orderData.message || "Order बनाने में समस्या हुई।"
//           );
//         }

//         if (!orderData.keyId || !orderData.razorpayOrderId) {
//           throw new Error(
//             "Razorpay order details अधूरी हैं।"
//           );
//         }

//         // STEP 4: RAZORPAY CHECKOUT
//         setBusy(false, "Pay Now");

//         const options = {
//           key: orderData.keyId,
//           amount: orderData.amount,
//           currency: orderData.currency || "INR",
//           name: "GS Market",
//           description: "GS Market Product Purchase",
//           order_id: orderData.razorpayOrderId,

//           prefill: {
//             name: orderData.customerName || customer.name,
//             contact: orderData.customerPhone || phone
//           },

//           notes: {
//             orderNumber: orderData.orderNumber || ""
//           },

//           theme: {
//             color: "#4f46e5"
//           },

//           modal: {
//             ondismiss: function () {
//               showCheckoutMessage(
//                 "Payment window बंद हुई। Payment status जाँचकर ही दोबारा भुगतान करें।"
//               );

//               setBusy(false, "Pay Now");
//             }
//           },

//           // STEP 5: PAYMENT VERIFICATION
//           handler: async function (paymentResponse) {
//             setBusy(true, "Payment verify हो रहा है...");

//             showCheckoutMessage(
//               "Payment verify हो रहा है। कृपया प्रतीक्षा करें..."
//             );

//             try {
//               const verifyResponse = await fetch(
//                 CHECKOUT_VERIFY_API,
//                 {
//                   method: "POST",
//                   credentials: "include",
//                   headers: {
//                     "Content-Type": "application/json",
//                     "Accept": "application/json"
//                   },
//                   body: JSON.stringify({
//                     razorpay_order_id:
//                       paymentResponse.razorpay_order_id,

//                     razorpay_payment_id:
//                       paymentResponse.razorpay_payment_id,

//                     razorpay_signature:
//                       paymentResponse.razorpay_signature
//                   })
//                 }
//               );

//               const verifyData = await verifyResponse.json();

//               if (!verifyResponse.ok || !verifyData.success) {
//                 throw new Error(
//                   verifyData.message ||
//                   "Payment verify नहीं हुआ।"
//                 );
//               }

//               state.cart = [];
//               renderCart();

//               showCheckoutMessage(
//                 "भुगतान सफल! आपका Order Number: " +
//                 (
//                   verifyData.orderNumber ||
//                   orderData.orderNumber ||
//                   ""
//                 )
//               );

//               form.reset();

//             } catch (verifyError) {
//               console.error(
//                 "GS Market payment verification:",
//                 verifyError
//               );

//               showCheckoutMessage(
//                 "Payment का final status verify नहीं हो सका। " +
//                 "यदि पैसे कटे हैं तो दोबारा भुगतान करने से पहले " +
//                 "order status जाँचें। Order: " +
//                 (orderData.orderNumber || "")
//               );

//             } finally {
//               setBusy(false, "Pay Now");
//             }
//           }
//         };

//         const checkout = new window.Razorpay(options);

//         checkout.on("payment.failed", function (response) {
//           console.error(
//             "Razorpay payment failed:",
//             response.error
//           );

//           showCheckoutMessage(
//             "Payment पूरा नहीं हुआ। यदि पैसे कटे हैं, " +
//             "तो order status जाँचें।"
//           );

//           setBusy(false, "Pay Now");
//         });

//         checkout.open();

//       } catch (error) {
//         console.error("GS Market checkout error:", error);

//         showCheckoutMessage(
//           error.message ||
//           "Checkout शुरू नहीं हो सका। कृपया फिर प्रयास करें।"
//         );

//         setBusy(false, "Pay Now");
//       }
//     }
//   );

//   // =====================================
//   // CLICK HANDLERS
//   // =====================================

//   document.addEventListener("click", event => {
//     const addButton = event.target.closest("[data-add-product]");

//     if (addButton) {
//       if (addButton.disabled) return;

//       const id = addButton.dataset.addProduct;

//       if (!addProduct(id)) return;

//       requestAnimationFrame(() => {
//         if (addButton.isConnected) {
//           animateProductToCart(addButton);
//         }
//       });

//       addButton.textContent = "✓ Added";
//       addButton.disabled = true;

//       window.setTimeout(() => {
//         if (addButton.isConnected) {
//           addButton.textContent = "🛒 Add";
//           addButton.disabled = false;
//         }
//       }, 650);

//       return;
//     }

//     const categoryButton = event.target.closest("[data-category]");

//     if (categoryButton) {
//       state.category =
//         categoryButton.dataset.category || "all";

//       renderCategories();
//       renderProducts();
//       return;
//     }

//     const quantityButton = event.target.closest(
//       "[data-quantity-change]"
//     );

//     if (quantityButton) {
//       changeQuantity(
//         quantityButton.dataset.quantityId,
//         Number(quantityButton.dataset.quantityChange)
//       );
//       return;
//     }

//     const removeButton = event.target.closest("[data-remove-item]");

//     if (removeButton) {
//       const id = removeButton.dataset.removeItem;

//       state.cart = state.cart.filter(
//         item => item.id !== id
//       );

//       renderCart();
//     }
//   });

//   // =====================================
//   // SEARCH AND CATEGORY
//   // =====================================

//   $("productSearch")?.addEventListener("input", event => {
//     state.search = event.target.value.trim();
//     renderProducts();
//   });

//   $("categoryFilter")?.addEventListener("change", event => {
//     state.category = event.target.value || "all";

//     renderCategories();
//     renderProducts();
//   });

//   // =====================================
//   // CART DRAWER EVENTS
//   // =====================================

//   $("openCart")?.addEventListener("click", openCart);
//   $("bottomViewCart")?.addEventListener("click", openCart);
//   $("closeCart")?.addEventListener("click", closeCart);
//   $("cartOverlay")?.addEventListener("click", closeCart);

//   document.addEventListener("keydown", event => {
//     if (event.key === "Escape") {
//       closeCart();
//       hideOutsideDeliveryArea();
//     }
//   });

//   // =====================================
//   // INITIALIZE
//   // =====================================

//   addDeliveryAreaStyles();
//   renderCart();

//   loadShopStatus();
//   loadProducts();

// })();





// (() => {
//   let deferredPrompt = null;

//   const STORAGE_KEY = "hhgs_market_install_later";

//   function showInstallPopup() {
//     if (document.getElementById("hhgsMarketInstall")) return;

//     if (
//       window.matchMedia("(display-mode: standalone)").matches ||
//       window.navigator.standalone === true
//     ) return;

//     const dismissed = Number(localStorage.getItem(STORAGE_KEY) || 0);

//     if (dismissed && Date.now() - dismissed < 7 * 86400000) return;

//     const style = document.createElement("style");

//     style.textContent = `
//       #hhgsMarketInstall {
//         position:fixed;
//         inset:0;
//         z-index:999999;
//         display:flex;
//         align-items:center;
//         justify-content:center;
//         padding:20px;
//         background:rgba(0,0,0,.6);
//       }
//       .hhgs-install-card {
//         width:100%;
//         max-width:330px;
//         background:white;
//         padding:25px;
//         border-radius:20px;
//         text-align:center;
//         box-shadow:0 10px 40px #0003;
//       }
//       .hhgs-install-card img {
//         width:85px;
//         height:85px;
//         object-fit:contain;
//         margin-bottom:20px;
//       }
//       .hhgs-install-card button {
//         width:100%;
//         padding:14px;
//         border:0;
//         border-radius:10px;
//         font-size:16px;
//         font-weight:bold;
//         cursor:pointer;
//       }
//       #hhgsInstallNow {
//         background:#5146ee;
//         color:white;
//       }
//       #hhgsInstallLater {
//         margin-top:10px;
//         background:#eee;
//         color:#333;
//       }
//     `;

//     document.head.appendChild(style);

//     const popup = document.createElement("div");
//     popup.id = "hhgsMarketInstall";

//     popup.innerHTML = `
//       <div class="hhgs-install-card">
//         <img src="/images/GS%20LOGO.png" alt="HHGS Logo">
//         <button id="hhgsInstallNow">Install Now</button>
//         <button id="hhgsInstallLater">Maybe Later</button>
//       </div>
//     `;

//     document.body.appendChild(popup);

//     document.getElementById("hhgsInstallNow").onclick = async () => {
//       if (!deferredPrompt) return;

//       const prompt = deferredPrompt;
//       deferredPrompt = null;

//       await prompt.prompt();

//       const result = await prompt.userChoice;

//       if (result.outcome === "accepted") {
//         popup.remove();
//       }
//     };

//     document.getElementById("hhgsInstallLater").onclick = () => {
//       localStorage.setItem(STORAGE_KEY, Date.now());
//       popup.remove();
//     };
//   }

//   window.addEventListener("beforeinstallprompt", event => {
//     event.preventDefault();
//     deferredPrompt = event;
//     showInstallPopup();
//   });

//   window.addEventListener("appinstalled", () => {
//     deferredPrompt = null;
//     document.getElementById("hhgsMarketInstall")?.remove();
//     localStorage.removeItem(STORAGE_KEY);
//   });

  
//   // =====================================
//   // HHGS PWA AUTO UPDATE
//   // =====================================

//   if ("serviceWorker" in navigator) {

//     let refreshing = false;

//     // New Service Worker activate hone par page reload
//     navigator.serviceWorker.addEventListener("controllerchange", () => {

//       if (refreshing) return;

//       refreshing = true;

//       console.log("HHGS: New version activated. Reloading...");

//       window.location.reload();

//     });

//     window.addEventListener("load", async () => {

//       try {

//         const reg = await navigator.serviceWorker.register(
//           "/service-worker.js",
//           {
//             updateViaCache: "none"
//           }
//         );

//         console.log("HHGS PWA Ready:", reg.scope);

//         // Update listener FIRST
//         reg.addEventListener("updatefound", () => {

//           const newWorker = reg.installing;

//           if (!newWorker) return;

//           console.log("HHGS: New update downloading...");

//           newWorker.addEventListener("statechange", () => {

//             console.log("HHGS SW State:", newWorker.state);

//             if (
//               newWorker.state === "installed" &&
//               navigator.serviceWorker.controller
//             ) {

//               console.log("HHGS: Activating new version...");

//               newWorker.postMessage("SKIP_WAITING");

//             }

//           });

//         });

//         // Check latest version
//         await reg.update();

//       } catch (err) {

//         console.error("HHGS PWA Error:", err);

//       }

//     });

//   }

// })();






(() => {
  "use strict";

  const PRODUCTS_API = "/market/api/products";
  const SHOP_STATUS_API = "/market/api/shop-status";
  const CHECKOUT_CREATE_API = "/market/api/checkout/create";
  const CHECKOUT_VERIFY_API = "/market/api/checkout/verify";
  const CART_STORAGE_KEY = "gsMarketCartV1";

  const $ = id => document.getElementById(id);

  const state = {
    products: [],
    cart: readCart(),
    category: "all",
    search: "",
    checkoutBusy: false,

    shop: {
      shopOpen: false,
      radiusKm: 2,
      latitude: null,
      longitude: null
    },

    // Manual Map Location
    manualLocation: null,
    map: null,
    mapCircle: null
};

  // =====================================
  // CART STORAGE
  // =====================================

  function readCart() {
    try {
      const saved = JSON.parse(
        localStorage.getItem(CART_STORAGE_KEY) || "[]"
      );

      if (!Array.isArray(saved)) return [];

      return saved
        .filter(item =>
          item &&
          typeof item.id === "string" &&
          Number(item.quantity) > 0
        )
        .map(item => ({
          id: item.id,
          name: String(item.name || "Product"),
          price: Math.max(0, Number(item.price) || 0),
          quantity: Math.max(
            1,
            Math.floor(Number(item.quantity) || 1)
          )
        }));
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(state.cart)
      );
    } catch (error) {
      console.error("Cart storage error:", error);
    }
  }

  // =====================================
  // HELPERS
  // =====================================

  function money(value) {
    const amount = Number(value);

    return "₹" + (
      Number.isFinite(amount) ? amount : 0
    ).toLocaleString("en-IN", {
      maximumFractionDigits: 2
    });
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function productId(product) {
    return String(
      product._id ||
      product.id ||
      product.productId ||
      ""
    );
  }

  function productName(product) {
    return String(
      product.name ||
      product.title ||
      product.productName ||
      "Product"
    );
  }

  function productPrice(product) {
    return Math.max(0, Number(
      product.price ??
      product.salePrice ??
      product.sellingPrice ??
      0
    ) || 0);
  }

  function oldPrice(product) {
    return Math.max(0, Number(
      product.oldPrice ??
      product.mrp ??
      product.originalPrice ??
      0
    ) || 0);
  }

  function productCategory(product) {
    return String(
      product.category ||
      product.categoryName ||
      "Other"
    ).trim();
  }

  function productImage(product) {
    return String(
      product.imageUrl ||
      product.image ||
      product.imageURL ||
      product.photo ||
      product.thumbnail ||
      ""
    ).trim();
  }

  function productStock(product) {
    if (product.stock != null) {
      return Math.max(0, Number(product.stock) || 0);
    }

    if (product.quantity != null) {
      return Math.max(0, Number(product.quantity) || 0);
    }

    return Infinity;
  }

  function cartQuantity() {
    return state.cart.reduce(
      (sum, item) => sum + item.quantity,
      0
    );
  }

  function cartSubtotal() {
    return state.cart.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
  }

  // =====================================
  // SHOP STATUS + SHOP LOCATION
  // =====================================
async function loadShopStatus() {
  try {
    const response = await fetch(SHOP_STATUS_API, {
      headers: { Accept: "application/json" },
      cache: "no-store"
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Shop status नहीं मिला।");
    }

    state.shop = {
      shopOpen: data.shopOpen === true,

      radiusKm: Number(data.radiusKm) > 0
        ? Number(data.radiusKm)
        : 2,

      latitude: data.shopLatitude != null &&
  data.shopLatitude !== ""
  ? Number(data.shopLatitude)
  : null,

longitude: data.shopLongitude != null &&
  data.shopLongitude !== ""
  ? Number(data.shopLongitude)
  : null
    };

    const statusElement = $("shopStatus");

    if (statusElement) {
      statusElement.textContent = state.shop.shopOpen
        ? "● Shop Open"
        : "● Shop Closed";

      statusElement.classList.toggle(
        "shop-open",
        state.shop.shopOpen
      );

      statusElement.classList.toggle(
        "shop-closed",
        !state.shop.shopOpen
      );
    }

  } catch (error) {
    console.error("Shop status error:", error);
  }
}

  // =====================================
  // GOOGLE MAPS DIRECTIONS
  // =====================================

  function getShopMapsUrl() {
    const lat = state.shop.latitude;
    const lon = state.shop.longitude;

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      return "";
    }

    return (
      "https://www.google.com/maps/dir/?api=1" +
      "&destination=" + encodeURIComponent(`${lat},${lon}`) +
      "&travelmode=driving"
    );
  }

  // =====================================
  // DELIVERY AREA OUTSIDE SCREEN
  // =====================================

  function showOutsideDeliveryArea(data = {}) {
    let overlay = $("deliveryAreaOverlay");

    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "deliveryAreaOverlay";
      document.body.appendChild(overlay);
    }

    const distance = Number(data.distanceKm);
    const radius = Number(data.radiusKm) > 0
      ? Number(data.radiusKm)
      : state.shop.radiusKm;

    const distanceText = Number.isFinite(distance)
      ? distance.toFixed(2)
      : "--";

    const mapsUrl = getShopMapsUrl();

    overlay.innerHTML = `
      <div class="delivery-area-backdrop">
        <section class="delivery-area-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="deliveryAreaTitle">

          <div class="delivery-area-icon">📍</div>

          <div class="delivery-area-label">
            DELIVERY AREA से बाहर
          </div>

          <h2 id="deliveryAreaTitle">
            अभी Delivery उपलब्ध नहीं है
          </h2>

          <div class="delivery-distance">
            ${escapeHTML(distanceText)} KM
          </div>

          <p class="delivery-area-description">
            आपकी location दुकान से
            <strong>${escapeHTML(distanceText)} KM</strong>
            दूर है।
          </p>

          <div class="delivery-area-info">
            <span>अभी केवल</span>
            <strong>${escapeHTML(radius)} KM</strong>
            <span>के अंदर ही delivery उपलब्ध है।</span>
          </div>

          ${
            mapsUrl
              ? `
                <a class="delivery-map-button"
                   href="${escapeHTML(mapsUrl)}"
                   target="_blank"
                   rel="noopener noreferrer">
                  <span>📍</span>
                  Go to Location
                </a>
              `
              : `
                <p class="delivery-map-unavailable">
                  दुकान की Google Maps location अभी उपलब्ध नहीं है।
                </p>
              `
          }

          <button type="button"
            class="delivery-close-button"
            id="closeDeliveryArea">
            वापस Shopping करें
          </button>

          <p class="delivery-area-footer">
            GS Market · Local Delivery Service
          </p>

        </section>
      </div>
    `;

    overlay.style.display = "block";
    document.body.style.overflow = "hidden";

    $("closeDeliveryArea")?.addEventListener("click", () => {
      overlay.style.display = "none";
      document.body.style.overflow = "";
    });
  }

  function hideOutsideDeliveryArea() {
    const overlay = $("deliveryAreaOverlay");

    if (overlay) {
      overlay.style.display = "none";
    }

    document.body.style.overflow = "";
  }

  // =====================================
  // DELIVERY AREA SCREEN CSS
  // =====================================

  function addDeliveryAreaStyles() {
    if ($("deliveryAreaStyles")) return;

    const style = document.createElement("style");
    style.id = "deliveryAreaStyles";

    style.textContent = `
      #deliveryAreaOverlay {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 999999;
      }

      .delivery-area-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, .76);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        overflow-y: auto;
      }

      .delivery-area-card {
        width: 100%;
        max-width: 420px;
        background: #fff;
        border-radius: 24px;
        padding: 28px 22px;
        text-align: center;
        box-shadow: 0 25px 80px rgba(0,0,0,.25);
        animation: deliveryPop .25s ease;
      }

      @keyframes deliveryPop {
        from {
          opacity: 0;
          transform: translateY(15px) scale(.97);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }

      .delivery-area-icon {
        width: 76px;
        height: 76px;
        margin: 0 auto 15px;
        border-radius: 50%;
        background: #fff1f2;
        display: grid;
        place-items: center;
        font-size: 36px;
      }

      .delivery-area-label {
        display: inline-block;
        background: #fff1f2;
        color: #dc2626;
        padding: 7px 13px;
        border-radius: 30px;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: .6px;
      }

      .delivery-area-card h2 {
        color: #111827;
        font-size: 22px;
        line-height: 1.35;
        margin: 17px 0 12px;
      }

      .delivery-distance {
        font-size: 38px;
        font-weight: 900;
        color: #dc2626;
        margin: 12px 0;
      }

      .delivery-area-description {
        color: #4b5563;
        font-size: 14px;
        line-height: 1.7;
        margin: 10px 0;
      }

      .delivery-area-info {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 5px;
        background: #f8fafc;
        border: 1px solid #e5e7eb;
        border-radius: 13px;
        padding: 14px 10px;
        margin: 18px 0;
        color: #475569;
        font-size: 13px;
      }

      .delivery-area-info strong {
        color: #111827;
        font-size: 17px;
      }

      .delivery-map-button {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        width: 100%;
        min-height: 52px;
        border-radius: 13px;
        background: #4f46e5;
        color: #fff !important;
        text-decoration: none !important;
        font-size: 16px;
        font-weight: 800;
        margin-top: 15px;
      }

      .delivery-map-button:active {
        transform: scale(.98);
      }

      .delivery-close-button {
        width: 100%;
        min-height: 48px;
        border: 1px solid #e5e7eb;
        border-radius: 13px;
        background: #fff;
        color: #374151;
        font-size: 14px;
        font-weight: 700;
        margin-top: 11px;
        cursor: pointer;
      }

      .delivery-map-unavailable {
        color: #b45309;
        font-size: 13px;
      }

      .delivery-area-footer {
        font-size: 11px;
        color: #9ca3af;
        margin: 19px 0 0;
      }

      @media(max-width:380px) {
        .delivery-area-card {
          padding: 23px 16px;
        }

        .delivery-area-card h2 {
          font-size: 19px;
        }

        .delivery-distance {
          font-size: 33px;
        }
      }
    `;

    document.head.appendChild(style);
  }




  function addComingSoonStyles() {
  if ($("comingSoonStyles")) return;

  const style = document.createElement("style");
  style.id = "comingSoonStyles";

  style.textContent = `
    .coming-soon-badge {
      position: absolute;
      top: 10px;
      left: 10px;
      z-index: 5;
      padding: 7px 11px;
      border-radius: 7px;
      background: #f59e0b;
      color: #111827;
      font-size: 10px;
      font-weight: 900;
      letter-spacing: .6px;
      box-shadow: 0 3px 10px rgba(0,0,0,.15);
    }

    .product-media {
      position: relative;
    }

    .coming-soon-button {
      background: #e5e7eb !important;
      color: #6b7280 !important;
      cursor: not-allowed !important;
      opacity: 1 !important;
      font-size: 11px !important;
    }

    .stock-unavailable {
      color: #d97706 !important;
      font-weight: 800;
    }
  `;

  document.head.appendChild(style);
}




  // =====================================
  // CATEGORIES
  // =====================================

  function renderCategories() {
    const categories = [
      ...new Set(state.products.map(productCategory))
    ].filter(Boolean).sort((a, b) => a.localeCompare(b));

    const nav = $("sideCategories");
    const select = $("categoryFilter");

    const icons = {
      mobiles: "▣",
      electronics: "⌨",
      fashion: "👕",
      footwear: "👟",
      home: "⌂",
      grocery: "🛍️",
      beauty: "✦"
    };

    if (nav) {
      nav.innerHTML = `
        <button type="button"
          class="category-item ${state.category === "all" ? "active" : ""}"
          data-category="all">
          <span class="category-icon">▦</span>
          <span>All Items</span>
        </button>

        ${categories.map(category => `
          <button type="button"
            class="category-item ${
              state.category === category ? "active" : ""
            }"
            data-category="${escapeHTML(category)}">
            <span class="category-icon">${
              icons[category.toLowerCase()] || "◈"
            }</span>
            <span>${escapeHTML(category)}</span>
          </button>
        `).join("")}
      `;
    }

    if (select) {
      select.innerHTML = `
        <option value="all">All Categories</option>
        ${categories.map(category => `
          <option value="${escapeHTML(category)}">
            ${escapeHTML(category)}
          </option>
        `).join("")}
      `;

      select.value = categories.includes(state.category)
        ? state.category
        : "all";
    }
  }

  // =====================================
  // FILTER PRODUCTS
  // =====================================

  function visibleProducts() {
    const query = state.search.toLowerCase();

    return state.products.filter(product => {
      const matchesCategory =
        state.category === "all" ||
        productCategory(product) === state.category;

      const searchableText = [
        productName(product),
        productCategory(product),
        product.brand || "",
        product.description || ""
      ].join(" ").toLowerCase();

      return matchesCategory &&
        searchableText.includes(query);
    });
  }

  // =====================================
  // RENDER PRODUCTS
  // =====================================

  // function renderProducts() {
  //   const grid = $("productGrid");
  //   const message = $("storeMessage");

  //   if (!grid) return;

  //   const filtered = visibleProducts();

  //   if (!filtered.length) {
  //     grid.innerHTML = "";

  //     if (message) {
  //       message.textContent = state.products.length
  //         ? "कोई matching product नहीं मिला।"
  //         : "अभी कोई product उपलब्ध नहीं है।";
  //     }

  //     return;
  //   }

  //   if (message) {
  //     message.textContent =
  //       `${filtered.length} products उपलब्ध हैं।`;
  //   }

  //   grid.innerHTML = filtered.map(product => {
  //     const id = productId(product);
  //     const name = productName(product);
  //     const price = productPrice(product);
  //     const mrp = oldPrice(product);
  //     const image = productImage(product);
  //     const stock = productStock(product);

  //     const rating = Number(
  //       product.rating ||
  //       product.averageRating ||
  //       0
  //     );

  //     const discount = mrp > price && mrp > 0
  //       ? Math.round((1 - price / mrp) * 100)
  //       : 0;

  //     const inStock = stock > 0;

  //     return `
  //       <article class="product-card"
  //         data-product-card="${escapeHTML(id)}">

  //         <div class="product-media">
  //           ${
  //             discount > 0
  //               ? `<span class="discount-badge">${discount}% OFF</span>`
  //               : ""
  //           }

  //           ${
  //             image
  //               ? `
  //                 <img
  //                   class="product-card-image"
  //                   src="${escapeHTML(image)}"
  //                   alt="${escapeHTML(name)}"
  //                   loading="lazy"
  //                   onerror="this.style.display='none'">
  //               `
  //               : `<div class="product-placeholder">🛍️</div>`
  //           }
  //         </div>

  //         <div class="product-card-body">
  //           <div class="product-meta">
  //             <span>${escapeHTML(productCategory(product))}</span>
  //             ${
  //               rating > 0
  //                 ? `<span class="product-rating">★ ${rating.toFixed(1)}</span>`
  //                 : ""
  //             }
  //           </div>

  //           <h3>${escapeHTML(name)}</h3>

  //           ${
  //             product.description
  //               ? `<p class="product-description">
  //                   ${escapeHTML(product.description)}
  //                 </p>`
  //               : ""
  //           }

  //           <div class="product-card-bottom">
  //             <div>
  //               <div class="product-price">${money(price)}</div>
  //               ${
  //                 mrp > price
  //                   ? `<span class="product-old-price">${money(mrp)}</span>`
  //                   : ""
  //               }
  //             </div>

  //             <button
  //               class="add-to-cart"
  //               type="button"
  //               data-add-product="${escapeHTML(id)}"
  //               ${!id || !inStock ? "disabled" : ""}>
  //               ${!inStock ? "Out of Stock" : "🛒 Add"}
  //             </button>
  //           </div>

  //           <div class="product-stock">
  //             ${inStock ? "● In Stock" : "● Out of Stock"}
  //           </div>
  //         </div>
  //       </article>
  //     `;
  //   }).join("");
  // }

function renderProducts() {
  const grid = $("productGrid");
  const message = $("storeMessage");

  if (!grid) return;

  const filtered = visibleProducts();

  if (!filtered.length) {
    grid.innerHTML = "";

    if (message) {
      message.textContent = state.products.length
        ? "कोई matching product नहीं मिला।"
        : "अभी कोई product उपलब्ध नहीं है।";
    }

    return;
  }

  if (message) {
    message.textContent = `${filtered.length} products उपलब्ध हैं।`;
  }

  grid.innerHTML = filtered.map(product => {
    const id = productId(product);
    const name = productName(product);
    const price = productPrice(product);
    const mrp = oldPrice(product);
    const image = productImage(product);
    const stock = productStock(product);

    const rating = Number(
      product.rating || product.averageRating || 0
    );

    const discount = mrp > price && mrp > 0
      ? Math.round((1 - price / mrp) * 100)
      : 0;

    const inStock = stock > 0;

    return `
      <article class="product-card"
        data-product-card="${escapeHTML(id)}">

        <div class="product-media">

          ${
            !inStock
              ? `<span class="coming-soon-badge">COMING SOON</span>`
              : discount > 0
                ? `<span class="discount-badge">${discount}% OFF</span>`
                : ""
          }

          ${
            image
              ? `
                <img
                  class="product-card-image"
                  src="${escapeHTML(image)}"
                  alt="${escapeHTML(name)}"
                  loading="lazy"
                  onerror="this.style.display='none'">
              `
              : `<div class="product-placeholder">🛍️</div>`
          }

        </div>

        <div class="product-card-body">

          <div class="product-meta">
            <span>${escapeHTML(productCategory(product))}</span>

            ${
              rating > 0
                ? `<span class="product-rating">★ ${rating.toFixed(1)}</span>`
                : ""
            }
          </div>

          <h3>${escapeHTML(name)}</h3>

          ${
            product.description
              ? `<p class="product-description">
                  ${escapeHTML(product.description)}
                </p>`
              : ""
          }

          <div class="product-card-bottom">

            <div>
              <div class="product-price">${money(price)}</div>

              ${
                mrp > price
                  ? `<span class="product-old-price">${money(mrp)}</span>`
                  : ""
              }
            </div>

            <button
              class="add-to-cart ${!inStock ? "coming-soon-button" : ""}"
              type="button"
              data-add-product="${escapeHTML(id)}"
              ${!id || !inStock ? "disabled" : ""}>
              ${!inStock ? "COMING SOON" : "🛒 Add"}
            </button>

          </div>

          <div class="product-stock ${!inStock ? "stock-unavailable" : ""}">
            ${inStock ? "● In Stock" : "● Currently Unavailable"}
          </div>

        </div>
      </article>
    `;
  }).join("");
}



  // =====================================
  // CART ANIMATION
  // =====================================

  function animateProductToCart(button) {
    const card = button.closest(".product-card");

    const source =
      card?.querySelector(".product-media img") ||
      card?.querySelector(".product-placeholder");

    const cartTarget =
      $("bottomViewCart") ||
      $("openCart");

    if (!source || !cartTarget) return;

    const start = source.getBoundingClientRect();
    const end = cartTarget.getBoundingClientRect();

    if (!start.width || !end.width) return;

    const flying = source.cloneNode(true);

    flying.classList.add("gs-flying-product");

    Object.assign(flying.style, {
      position: "fixed",
      left: `${start.left + start.width / 2}px`,
      top: `${start.top + start.height / 2}px`,
      width: `${start.width}px`,
      height: `${start.height}px`,
      objectFit: "contain",
      borderRadius: "12px",
      zIndex: "999999",
      pointerEvents: "none",
      margin: "0",
      transform: "translate(-50%, -50%) scale(1)",
      transition: "all 650ms ease"
    });

    document.body.appendChild(flying);
    flying.getBoundingClientRect();

    requestAnimationFrame(() => {
      const target = cartTarget.getBoundingClientRect();

      flying.style.left =
        `${target.left + target.width / 2}px`;

      flying.style.top =
        `${target.top + target.height / 2}px`;

      flying.style.width = "18px";
      flying.style.height = "18px";
      flying.style.opacity = "0.2";
      flying.style.transform =
        "translate(-50%, -50%) scale(.2)";
    });

    window.setTimeout(() => flying.remove(), 750);
  }

  // =====================================
  // RENDER CART
  // =====================================
function renderCart() {
    const count = cartQuantity();
    const subtotal = cartSubtotal();

    // HHGS23 DELIVERY CHARGE
    // ₹1–₹98 = ₹20
    // ₹99 या अधिक = FREE
    const deliveryCharge =
  subtotal > 0 && subtotal < 100 ? 20 : 0;

    const total = subtotal + deliveryCharge;

    if ($("cartCount")) {
      $("cartCount").textContent = String(count);
    }

    if ($("cartSubtotal")) {
      $("cartSubtotal").textContent = money(subtotal);
    }

    if ($("cartDelivery")) {
      $("cartDelivery").textContent =
        deliveryCharge > 0
          ? money(deliveryCharge)
          : "FREE";
    }

    if ($("cartTotal")) {
      $("cartTotal").textContent = money(total);
    }

    const bottomBar = $("bottomCartBar");

    if (bottomBar) {
      bottomBar.classList.toggle("has-items", count > 0);
      bottomBar.setAttribute(
        "aria-hidden",
        count > 0 ? "false" : "true"
      );
    }

    if ($("bottomCartStatus")) {
      $("bottomCartStatus").textContent = count
        ? `${count} ITEM${count === 1 ? "" : "S"} IN CART`
        : "CART IS EMPTY";
    }

    if ($("bottomCartTotal")) {
        $("bottomCartTotal").textContent = money(subtotal);
      }

    const container = $("cartItems");

    if (container) {
      if (!state.cart.length) {
        container.innerHTML = `
          <div class="cart-empty">
            <div style="font-size:45px">🛒</div>
            <h3>Your cart is empty</h3>
            <p>अपनी पसंद के products जोड़ें।</p>
          </div>
        `;
      } else {
        container.innerHTML = state.cart.map(item => `
          <div class="cart-item">
            <div>
              <h4>${escapeHTML(item.name)}</h4>
              <div class="cart-item-price">
                ${money(item.price)} each
              </div>

              <div class="quantity-controls">
                <button type="button"
                  data-quantity-change="-1"
                  data-quantity-id="${escapeHTML(item.id)}">−</button>

                <strong>${item.quantity}</strong>

                <button type="button"
                  data-quantity-change="1"
                  data-quantity-id="${escapeHTML(item.id)}">+</button>

                <button type="button"
                  data-remove-item="${escapeHTML(item.id)}">
                  Remove
                </button>
              </div>
            </div>

            <strong>
              ${money(item.price * item.quantity)}
            </strong>
          </div>
        `).join("");
      }
    }

    saveCart();
}

  // =====================================
  // ADD PRODUCT
  // =====================================

  function addProduct(id) {
  const product = state.products.find(
    item => productId(item) === id
  );

  if (!product) return false;

  const stock = productStock(product);

  if (stock <= 0) {
    alert("यह Product अभी उपलब्ध नहीं है। COMING SOON!");
    return false;
  }

  const existing = state.cart.find(item => item.id === id);
  const nextQuantity = (existing?.quantity || 0) + 1;

  if (nextQuantity > stock) {
    alert("इस Product का पर्याप्त Stock उपलब्ध नहीं है।");
    return false;
  }

  if (existing) {
    existing.quantity = nextQuantity;
    existing.name = productName(product);
    existing.price = productPrice(product);
  } else {
    state.cart.push({
      id,
      name: productName(product),
      price: productPrice(product),
      quantity: 1
    });
  }

  renderCart();
  return true;
}

  function changeQuantity(id, amount) {
    const item = state.cart.find(entry => entry.id === id);
    if (!item) return;

    const nextQuantity = item.quantity + amount;

    if (nextQuantity <= 0) {
      state.cart = state.cart.filter(entry => entry.id !== id);
      renderCart();
      return;
    }

    const product = state.products.find(
      entry => productId(entry) === id
    );

    if (product && nextQuantity > productStock(product)) {
      alert("उपलब्ध stock से अधिक quantity नहीं जोड़ सकते।");
      return;
    }

    item.quantity = nextQuantity;
    renderCart();
  }

  // =====================================
  // CART DRAWER
  // =====================================

  function openCart() {
    $("cartDrawer")?.classList.add("open", "is-open");
    $("cartOverlay")?.classList.add("visible", "is-visible");
    $("cartDrawer")?.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";
  }

  function closeCart() {
    $("cartDrawer")?.classList.remove("open", "is-open");
    $("cartOverlay")?.classList.remove("visible", "is-visible");
    $("cartDrawer")?.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";
  }

  // =====================================
  // LOAD PRODUCTS
  // =====================================

async function loadProducts() {
    const message = $("storeMessage");
    const grid = $("productGrid");

    if (message) {
        message.textContent = "Products load हो रहे हैं…";
    }

    try {
        const response = await fetch(PRODUCTS_API, {
            method: "GET",
            cache: "no-store",
            headers: {
                "Accept": "application/json",
                "Cache-Control": "no-cache"
            }
        });

        if (!response.ok) {
            throw new Error(
                `Products API error: HTTP ${response.status}`
            );
        }

        const result = await response.json();

        const products = Array.isArray(result)
            ? result
            : Array.isArray(result.products)
                ? result.products
                : Array.isArray(result.data)
                    ? result.data
                    : Array.isArray(result.items)
                        ? result.items
                        : null;

        if (!products) {
            throw new Error("Products की list नहीं मिली।");
        }

        state.products = products;

        // Remove products from cart if they are out of stock.
// Also limit cart quantity to currently available stock.
state.cart = state.cart.reduce((updatedCart, item) => {
  const product = products.find(
    p => productId(p) === item.id
  );

  if (!product) return updatedCart;

  const stock = productStock(product);

  if (stock <= 0) return updatedCart;

  updatedCart.push({
    id: item.id,
    name: productName(product),
    price: productPrice(product),
    quantity: Math.min(item.quantity, stock)
  });

  return updatedCart;
}, []);

        renderCategories();
        renderProducts();
        renderCart();

    } catch (error) {
        console.error("GS Market products error:", error);

        if (message) {
            message.textContent =
                "Products load नहीं हुए। Backend API जाँचें।";
        }

        if (grid) grid.innerHTML = "";
    }
}


  // =====================================
  // GPS LOCATION
  // =====================================

  function getCustomerGPS() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        return reject(
          new Error("आपका browser GPS support नहीं करता।")
        );
      }

      if (!window.isSecureContext) {
        return reject(
          new Error("GPS के लिए HTTPS वेबसाइट जरूरी है।")
        );
      }

      navigator.geolocation.getCurrentPosition(
        position => {
          const latitude = position.coords.latitude;
          const longitude = position.coords.longitude;

          if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180
          ) {
            return reject(
              new Error("GPS coordinates सही नहीं मिले।")
            );
          }

          resolve({
            latitude,
            longitude,
            accuracy: position.coords.accuracy
          });
        },

        error => {
          let message;

          switch (error.code) {
            case 1:
              message =
                "Order करने के लिए अपनी GPS location Allow करें।";
              break;

            case 2:
              message =
                "आपकी GPS location उपलब्ध नहीं है। Location चालू करें।";
              break;

            case 3:
              message =
                "GPS location मिलने में समय लग रहा है। दोबारा कोशिश करें।";
              break;

            default:
              message = "GPS location नहीं मिल सकी।";
          }

          reject(new Error(message));
        },

        {
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 0
        }
      );
    });
  }






// =====================================
// MANUAL MAP LOCATION PICKER
// =====================================

function addManualMapStyles() {
  if ($("manualMapStyles")) return;

  const style = document.createElement("style");
  style.id = "manualMapStyles";

  style.textContent = `
    #manualMapModal {
      box-sizing:border-box;
    }

    #manualMapModal * {
      box-sizing:border-box;
    }

    #customerMap {
      z-index:1;
    }

    .leaflet-container {
      font-family:inherit;
    }
  `;

  document.head.appendChild(style);
}

function openManualMap() {
  if (!window.L) {
    showCheckoutMessage("Map load नहीं हुआ। दोबारा कोशिश करें।");
    return;
  }

  if (
    !Number.isFinite(state.shop.latitude) ||
    !Number.isFinite(state.shop.longitude)
  ) {
    showCheckoutMessage("दुकान की Map Location उपलब्ध नहीं है।");
    return;
  }

  const modal = $("manualMapModal");
  modal.style.display = "block";
  document.body.style.overflow = "hidden";

  if (!state.map) {
    const shopLat = state.shop.latitude;
    const shopLon = state.shop.longitude;
    const radius = state.shop.radiusKm * 1000;

    const initialLocation = state.manualLocation || {
      latitude: shopLat,
      longitude: shopLon
    };

    state.map = L.map("customerMap", {
      zoomControl: true
    }).setView(
      [initialLocation.latitude, initialLocation.longitude],
      15
    );

    L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap"
      }
    ).addTo(state.map);

    // SHOP MARKER
    L.marker([shopLat, shopLon])
      .addTo(state.map)
      .bindPopup("🏪 GS Market Shop");

    // GREEN DELIVERY RADIUS
    state.mapCircle = L.circle(
      [shopLat, shopLon],
      {
        radius,
        color: "#16a34a",
        weight: 2,
        fillColor: "#22c55e",
        fillOpacity: 0.18
      }
    ).addTo(state.map);

    state.map.on("moveend", updateMapDistance);
  }

  setTimeout(() => {
    state.map.invalidateSize();
    updateMapDistance();
  }, 250);
}

function updateMapDistance() {
  if (!state.map) return;

  const center = state.map.getCenter();

  const shopPoint = L.latLng(
    state.shop.latitude,
    state.shop.longitude
  );

  const distanceKm =
    shopPoint.distanceTo(center) / 1000;

  const inside =
    distanceKm <= state.shop.radiusKm;

  const info = $("mapDistanceInfo");

  info.style.color = inside ? "#15803d" : "#dc2626";

  info.textContent = inside
    ? `✓ Delivery उपलब्ध है · ${distanceKm.toFixed(2)} KM`
    : `✕ ${distanceKm.toFixed(2)} KM · Delivery Area से बाहर`;

  $("confirmMapLocation").disabled = !inside;

  $("confirmMapLocation").style.opacity =
    inside ? "1" : ".5";
}

function confirmManualMapLocation() {
  if (!state.map) return;

  const center = state.map.getCenter();

  const distanceKm =
    L.latLng(
      state.shop.latitude,
      state.shop.longitude
    ).distanceTo(center) / 1000;

  if (distanceKm > state.shop.radiusKm) {
    showCheckoutMessage(
      "कृपया दुकान के 2 KM के अंदर की लोकेशन चुनें।"
    );
    return;
  }

  state.manualLocation = {
    latitude: center.lat,
    longitude: center.lng
  };

  $("selectedMapLocation").textContent =
    `✓ Map Location चुनी गई · ${distanceKm.toFixed(2)} KM`;

  $("manualMapModal").style.display = "none";
  document.body.style.overflow = "";

  showCheckoutMessage(
    "आपकी Delivery Location सफलतापूर्वक चुन ली गई है।"
  );
}

const manualMapButton = $("openManualMap");

if (manualMapButton) {
  manualMapButton.addEventListener("click", function (event) {
    event.preventDefault();

    console.log("Manual Map Button Clicked");

    try {
      openManualMap();
    } catch (error) {
      console.error("Manual Map Error:", error);
      showCheckoutMessage(error.message);
    }
  });
}

$("closeManualMap")?.addEventListener("click", () => {
  $("manualMapModal").style.display = "none";
  document.body.style.overflow = "";
});

$("confirmMapLocation")?.addEventListener(
  "click",
  confirmManualMapLocation
);

addManualMapStyles();





  // =====================================
  // CHECKOUT MESSAGE
  // =====================================

  function showCheckoutMessage(message) {
    const element = $("checkoutMessage");

    if (element) {
      element.textContent = message;
    } else {
      alert(message);
    }
  }


  // =====================================
  // PREMIUM ORDER CONFIRMATION SCREEN
  // =====================================

  function addOrderConfirmationStyles() {
    if ($("gsOrderConfirmationStyles")) return;

    const style = document.createElement("style");
    style.id = "gsOrderConfirmationStyles";
    style.textContent = `
      #gsOrderConfirmation {
        position: fixed;
        inset: 0;
        z-index: 1000001;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 16px;
        overflow-y: auto;
        background: rgba(15, 23, 42, .72);
        backdrop-filter: blur(7px);
      }
      #gsOrderConfirmation .gs-confirm-card {
        width: 100%;
        max-width: 440px;
        max-height: calc(100dvh - 32px);
        overflow-y: auto;
        padding: 28px 22px 22px;
        border-radius: 25px;
        background: #fff;
        text-align: center;
        box-shadow: 0 24px 80px rgba(0,0,0,.28);
        animation: gsConfirmIn .3s ease both;
      }
      @keyframes gsConfirmIn {
        from { opacity: 0; transform: translateY(18px) scale(.97); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .gs-confirm-brand {
        color: #5146ee;
        font-size: 12px;
        font-weight: 900;
        letter-spacing: 1.5px;
      }
      .gs-confirm-check {
        display: grid;
        place-items: center;
        width: 82px;
        height: 82px;
        margin: 22px auto 15px;
        border-radius: 50%;
        color: #fff;
        background: linear-gradient(145deg,#22c55e,#16a34a);
        box-shadow: 0 10px 25px rgba(34,197,94,.25);
        font-size: 43px;
        font-weight: 800;
      }
      .gs-confirm-title {
        margin: 0;
        color: #111827;
        font-size: 23px;
        line-height: 1.25;
        font-weight: 900;
      }
      .gs-confirm-subtitle {
        margin: 9px 0 20px;
        color: #64748b;
        font-size: 13px;
        line-height: 1.6;
      }
      .gs-confirm-details {
        padding: 16px;
        border: 1px solid #e8eaf2;
        border-radius: 17px;
        background: #fafaff;
        text-align: left;
      }
      .gs-confirm-order-label {
        color: #64748b;
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 1px;
      }
      .gs-confirm-order-number {
        margin: 5px 0 15px;
        color: #17134f;
        font-size: 19px;
        font-weight: 900;
        overflow-wrap: anywhere;
      }
      .gs-confirm-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 0;
        border-top: 1px dashed #e2e8f0;
        color: #64748b;
        font-size: 12px;
      }
      .gs-confirm-row strong {
        color: #1e293b;
        font-size: 13px;
        text-align: right;
        overflow-wrap: anywhere;
      }
      .gs-confirm-paid {
        color: #15803d !important;
        font-weight: 900;
      }
      .gs-confirm-total {
        color: #5146ee !important;
        font-size: 18px !important;
      }
      .gs-confirm-preparing {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        margin: 17px 0;
        padding: 12px;
        border-radius: 13px;
        background: #f0fdf4;
        color: #166534;
        font-size: 12px;
        font-weight: 700;
      }
      .gs-confirm-track {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        min-height: 52px;
        border: 0;
        border-radius: 14px;
        background: #5146ee;
        color: #fff !important;
        text-decoration: none !important;
        font-size: 15px;
        font-weight: 850;
        cursor: pointer;
      }
      .gs-confirm-continue {
        width: 100%;
        min-height: 48px;
        margin-top: 10px;
        border: 1px solid #dddafc;
        border-radius: 14px;
        background: #fff;
        color: #5146ee;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
      }
      .gs-confirm-help {
        margin: 17px 0 0;
        color: #94a3b8;
        font-size: 11px;
      }
      @media(max-width:380px) {
        #gsOrderConfirmation .gs-confirm-card { padding: 23px 16px 18px; }
        .gs-confirm-title { font-size: 21px; }
      }
    `;
    document.head.appendChild(style);
  }

 
function showOrderConfirmation(details = {}) {
  addOrderConfirmationStyles();

  let overlay = $("gsOrderConfirmation");

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "gsOrderConfirmation";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Order confirmation");
    document.body.appendChild(overlay);
  }

  const orderNumber = String(details.orderNumber || "Confirmed");
  const customerName = String(details.customerName || "Customer");
  const customerPhone = String(details.customerPhone || "");

  const total = Number(details.total) || 0;
  const amountPaid = Number(details.amountPaid) || 0;
  const amountDue = Number(details.amountDue) || 0;

  const paymentMethod = details.paymentMethod || "Razorpay";
  const paymentStatus = details.paymentStatus || "Pending";
  const orderStatus = details.orderStatus || "Pending";

  const isCOD = paymentMethod === "COD";

  const paymentStatusText = {
    Paid: "✓ FULLY PAID",
    PartiallyPaid: "✓ ₹1 PAID",
    Pending: "PAYMENT PENDING",
    Failed: "PAYMENT FAILED",
    Refunded: "REFUNDED"
  }[paymentStatus] || paymentStatus;

  overlay.innerHTML = `
    <section class="gs-confirm-card">

      <div class="gs-confirm-brand">GS MARKET · HHGS23</div>

      <div class="gs-confirm-check" aria-hidden="true">✓</div>

      <h2 class="gs-confirm-title">Order Placed Successfully!</h2>

      <p class="gs-confirm-subtitle">
        Thank you for shopping with GS Market.<br>
        आपका ऑर्डर सफलतापूर्वक प्राप्त हो गया है।
      </p>

      <div class="gs-confirm-details">

        <div class="gs-confirm-order-label">ORDER NUMBER</div>

        <div class="gs-confirm-order-number">
          ${escapeHTML(orderNumber)}
        </div>

        <div class="gs-confirm-row">
          <span>Customer</span>
          <strong>${escapeHTML(customerName)}</strong>
        </div>

        <div class="gs-confirm-row">
          <span>Mobile</span>
          <strong>${escapeHTML(customerPhone || "—")}</strong>
        </div>

        <div class="gs-confirm-row">
          <span>Payment Method</span>
          <strong>${isCOD ? "Cash on Delivery" : "Online Payment"}</strong>
        </div>

        <div class="gs-confirm-row">
          <span>Payment Status</span>
          <strong class="gs-confirm-paid">
            ${escapeHTML(paymentStatusText)}
          </strong>
        </div>

        <div class="gs-confirm-row">
          <span>Order Status</span>
          <strong>${escapeHTML(orderStatus)}</strong>
        </div>

        <div class="gs-confirm-row">
          <span>Order Total</span>
          <strong class="gs-confirm-total">${money(total)}</strong>
        </div>

        <div class="gs-confirm-row">
          <span>Online Paid</span>
          <strong class="gs-confirm-paid">${money(amountPaid)}</strong>
        </div>

        <div class="gs-confirm-row">
          <span>${isCOD ? "Delivery पर Cash देना है" : "Remaining Amount"}</span>
          <strong>${money(amountDue)}</strong>
        </div>

      </div>

      <div class="gs-confirm-preparing">
        <span aria-hidden="true">🛵</span>
        <span>Your order is being prepared</span>
      </div>

      <a class="gs-confirm-track" href="/market/track-order">
        Track Your Order&nbsp; →
      </a>

      <button class="gs-confirm-continue"
        type="button"
        id="gsContinueShopping">
        Continue Shopping
      </button>

      <p class="gs-confirm-help">Need help? Contact Support</p>

    </section>
  `;

  overlay.style.display = "flex";
  document.body.style.overflow = "hidden";

  $("gsContinueShopping")?.addEventListener("click", () => {
    overlay.style.display = "none";
    document.body.style.overflow = "";
    $("productGrid")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });
}


  // =====================================
  // CHECKOUT
  // =====================================

  $("checkoutForm")?.addEventListener(
    "submit",
    async event => {
      event.preventDefault();

      if (state.checkoutBusy) return;

      const form = $("checkoutForm");
      const payButton = $("payButton");

      const setBusy = (busy, text) => {
        state.checkoutBusy = busy;

        if (payButton) {
          payButton.disabled = busy;
          payButton.textContent = text;
        }
      };

      if (!state.cart.length) {
        showCheckoutMessage("पहले cart में product जोड़ें।");
        return;
      }

      const customer = {
        name: $("customerName")?.value.trim() || "",
        phone: $("customerPhone")?.value.trim() || "",
        address: $("customerAddress")?.value.trim() || ""
      };

      // SELECTED PAYMENT METHOD
const paymentMethod =
  document.querySelector('input[name="paymentMethod"]:checked')?.value
  || "Razorpay";

if (!["Razorpay", "COD"].includes(paymentMethod)) {
  showCheckoutMessage("कृपया सही Payment Method चुनें।");
  return;
}

      if (
        !customer.name ||
        !customer.phone ||
        !customer.address
      ) {
        showCheckoutMessage(
          "कृपया नाम, मोबाइल नंबर और पूरा पता भरें।"
        );
        return;
      }

      const phone = customer.phone.replace(/\D/g, "");

      if (!/^\d{10}$/.test(phone)) {
        showCheckoutMessage(
          "कृपया 10 अंकों का सही मोबाइल नंबर भरें।"
        );
        return;
      }

      if (typeof window.Razorpay !== "function") {
  showCheckoutMessage(
    "Payment Checkout load नहीं हुआ। पेज Refresh करें।"
  );
  return;
}

      setBusy(true, "GPS location प्राप्त हो रही है...");
      showCheckoutMessage(
        "कृपया GPS permission Allow करें..."
      );

      try {
        // STEP 1: CUSTOMER GPS
        let gps;

if (state.manualLocation) {
  gps = {
    latitude: state.manualLocation.latitude,
    longitude: state.manualLocation.longitude
  };
} else {
  gps = await getCustomerGPS();
}

        console.log("GS Market GPS:", {
          latitude: gps.latitude,
          longitude: gps.longitude,
          accuracy: gps.accuracy
        });

        // STEP 2: CART ITEMS
        const items = state.cart.map(item => ({
          productId: item.id,
          quantity: item.quantity
        }));

        setBusy(true, "Order बनाया जा रहा है...");

        // STEP 3: CREATE ORDER
        const createResponse = await fetch(
          CHECKOUT_CREATE_API,
          {
            method: "POST",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
              "Accept": "application/json"
            },
            body: JSON.stringify({
  customer,
  items,
  paymentMethod,

  latitude: gps.latitude,
  longitude: gps.longitude,

  location: {
    latitude: gps.latitude,
    longitude: gps.longitude
  }
})
          }
        );

        const orderData = await createResponse.json();

        // DELIVERY AREA OUTSIDE
        if (
          createResponse.status === 403 &&
          orderData.code === "OUTSIDE_DELIVERY_RADIUS"
        ) {
          setBusy(false, "Pay Now");
          showOutsideDeliveryArea(orderData);
          return;
        }

        if (!createResponse.ok || !orderData.success) {
          throw new Error(
            orderData.message || "Order बनाने में समस्या हुई।"
          );
        }

        if (!orderData.keyId || !orderData.razorpayOrderId) {
          throw new Error(
            "Razorpay order details अधूरी हैं।"
          );
        }

        const razorpayAmount = Number(orderData.amount);

if (
  !Number.isFinite(razorpayAmount) ||
  razorpayAmount <= 0
) {
  throw new Error("Payment Amount सही नहीं मिला।");
}

        
        // STEP 4: RAZORPAY CHECKOUT
        setBusy(true, "Payment Window खुल रही है...");
        const options = {
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency || "INR",
          name: "GS Market",

          description: paymentMethod === "COD"
            ? "COD Order Confirmation Fee"
            : "GS Market Product Purchase",

          order_id: orderData.razorpayOrderId,

          prefill: {
            name: orderData.customerName || customer.name,
            contact: orderData.customerPhone || phone
          },

          notes: {
            orderNumber: orderData.orderNumber || "",
            paymentMethod
          },

          theme: {
            color: "#4f46e5"
          },

          modal: {
            ondismiss: function () {
              showCheckoutMessage(
                "Payment window बंद हुई। Payment status जाँचकर ही दोबारा भुगतान करें।"
              );
              setBusy(false, "Pay Now");
            }
          },

          handler: async function (paymentResponse) {
            setBusy(true, "Payment verify हो रहा है...");
            showCheckoutMessage("Payment verify हो रहा है...");

            try {
              const verifyResponse = await fetch(
                CHECKOUT_VERIFY_API,
                {
                  method: "POST",
                  credentials: "include",
                  headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                  },
                  body: JSON.stringify({
                    razorpay_order_id:
                      paymentResponse.razorpay_order_id,

                    razorpay_payment_id:
                      paymentResponse.razorpay_payment_id,

                    razorpay_signature:
                      paymentResponse.razorpay_signature
                  })
                }
              );

              const verifyData = await verifyResponse.json();

              if (!verifyResponse.ok || !verifyData.success) {
                throw new Error(
                  verifyData.message || "Payment verify नहीं हुआ।"
                );
              }

              // Clear cart only after server verification
              state.cart = [];
              renderCart();

              showOrderConfirmation({
                orderNumber:
                  verifyData.orderNumber || orderData.orderNumber,

                customerName:
                  verifyData.customerName ||
                  orderData.customerName ||
                  customer.name,

                customerPhone:
                  verifyData.customerPhone ||
                  orderData.customerPhone ||
                  phone,

                total: Number(
                  verifyData.totalAmount ?? orderData.totalAmount
                ),

                paymentMethod:
                  verifyData.paymentMethod || paymentMethod,

                amountPaid: Number(
                  verifyData.amountPaid ?? orderData.amountToPay
                ),

                amountDue: Number(
                  verifyData.amountDue ?? orderData.amountDue
                ),

                paymentStatus: verifyData.paymentStatus,
                orderStatus: verifyData.orderStatus
              });

              form.reset();

            } catch (verifyError) {
              console.error("Payment verification:", verifyError);

              showCheckoutMessage(
                "Payment verify नहीं हो सका। यदि पैसे कटे हैं तो दोबारा भुगतान करने से पहले Order Status जाँचें। Order: " +
                (orderData.orderNumber || "")
              );

            } finally {
              setBusy(false, "Pay Now");
            }
          }
        };

        const checkout = new window.Razorpay(options);

        checkout.on("payment.failed", function (response) {
          console.error("Razorpay payment failed:", response.error);

          showCheckoutMessage(
            "Payment पूरा नहीं हुआ। यदि पैसे कटे हैं तो Order Status जाँचें।"
          );

          setBusy(false, "Pay Now");
        });

        checkout.open();


      } catch (error) {
        console.error("GS Market checkout error:", error);

        showCheckoutMessage(
          error.message ||
          "Checkout शुरू नहीं हो सका। कृपया फिर प्रयास करें।"
        );

        setBusy(false, "Pay Now");
      }
    }
  );

  // =====================================
  // CLICK HANDLERS
  // =====================================

  document.addEventListener("click", event => {
    const addButton = event.target.closest("[data-add-product]");

    if (addButton) {
      if (addButton.disabled) return;

      const id = addButton.dataset.addProduct;

      if (!addProduct(id)) return;

      requestAnimationFrame(() => {
        if (addButton.isConnected) {
          animateProductToCart(addButton);
        }
      });

      addButton.textContent = "✓ Added";
      addButton.disabled = true;

      window.setTimeout(() => {
        if (addButton.isConnected) {
          addButton.textContent = "🛒 Add";
          addButton.disabled = false;
        }
      }, 650);

      return;
    }

    const categoryButton = event.target.closest("[data-category]");

    if (categoryButton) {
      state.category =
        categoryButton.dataset.category || "all";

      renderCategories();
      renderProducts();
      return;
    }

    const quantityButton = event.target.closest(
      "[data-quantity-change]"
    );

    if (quantityButton) {
      changeQuantity(
        quantityButton.dataset.quantityId,
        Number(quantityButton.dataset.quantityChange)
      );
      return;
    }

    const removeButton = event.target.closest("[data-remove-item]");

    if (removeButton) {
      const id = removeButton.dataset.removeItem;

      state.cart = state.cart.filter(
        item => item.id !== id
      );

      renderCart();
    }
  });

  // =====================================
  // SEARCH AND CATEGORY
  // =====================================

  $("productSearch")?.addEventListener("input", event => {
    state.search = event.target.value.trim();
    renderProducts();
  });

  $("categoryFilter")?.addEventListener("change", event => {
    state.category = event.target.value || "all";

    renderCategories();
    renderProducts();
  });

  // =====================================
  // CART DRAWER EVENTS
  // =====================================

  $("openCart")?.addEventListener("click", openCart);
  $("bottomViewCart")?.addEventListener("click", openCart);
  $("closeCart")?.addEventListener("click", closeCart);
  $("cartOverlay")?.addEventListener("click", closeCart);

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeCart();
      hideOutsideDeliveryArea();
    }
  });

  // =====================================
  // INITIALIZE
  // =====================================

  addDeliveryAreaStyles();
  addComingSoonStyles();
  renderCart();

  loadShopStatus();
  loadProducts();

})();





(() => {
  let deferredPrompt = null;

  const STORAGE_KEY = "hhgs_market_install_later";

  function showInstallPopup() {
    if (document.getElementById("hhgsMarketInstall")) return;

    if (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    ) return;

    const dismissed = Number(localStorage.getItem(STORAGE_KEY) || 0);

    if (dismissed && Date.now() - dismissed < 7 * 86400000) return;

    const style = document.createElement("style");

    style.textContent = `
      #hhgsMarketInstall {
        position:fixed;
        inset:0;
        z-index:999999;
        display:flex;
        align-items:center;
        justify-content:center;
        padding:20px;
        background:rgba(0,0,0,.6);
      }
      .hhgs-install-card {
        width:100%;
        max-width:330px;
        background:white;
        padding:25px;
        border-radius:20px;
        text-align:center;
        box-shadow:0 10px 40px #0003;
      }
      .hhgs-install-card img {
        width:85px;
        height:85px;
        object-fit:contain;
        margin-bottom:20px;
      }
      .hhgs-install-card button {
        width:100%;
        padding:14px;
        border:0;
        border-radius:10px;
        font-size:16px;
        font-weight:bold;
        cursor:pointer;
      }
      #hhgsInstallNow {
        background:#5146ee;
        color:white;
      }
      #hhgsInstallLater {
        margin-top:10px;
        background:#eee;
        color:#333;
      }
    `;

    document.head.appendChild(style);

    const popup = document.createElement("div");
    popup.id = "hhgsMarketInstall";

    popup.innerHTML = `
      <div class="hhgs-install-card">
        <img src="/images/GS%20LOGO.png" alt="HHGS Logo">
        <button id="hhgsInstallNow">Install Now</button>
        <button id="hhgsInstallLater">Maybe Later</button>
      </div>
    `;

    document.body.appendChild(popup);

    document.getElementById("hhgsInstallNow").onclick = async () => {
      if (!deferredPrompt) return;

      const prompt = deferredPrompt;
      deferredPrompt = null;

      await prompt.prompt();

      const result = await prompt.userChoice;

      if (result.outcome === "accepted") {
        popup.remove();
      }
    };

    document.getElementById("hhgsInstallLater").onclick = () => {
      localStorage.setItem(STORAGE_KEY, Date.now());
      popup.remove();
    };
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
    showInstallPopup();
  });

  // window.addEventListener("appinstalled", () => {
  //   deferredPrompt = null;
  //   document.getElementById("hhgsMarketInstall")?.remove();
  //   localStorage.removeItem(STORAGE_KEY);
  // });


  window.addEventListener("appinstalled", async () => {
  console.log("✅ HHGS APP INSTALLED");

  deferredPrompt = null;

  document.getElementById("hhgsMarketInstall")?.remove();

  localStorage.removeItem(STORAGE_KEY);

  try {
    const response = await fetch("/analytics/install", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({})
    });

    const result = await response.json();

    console.log("HHGS Install Analytics:", result);

  } catch (error) {
    console.error("Install Analytics Error:", error);
  }
});

  
  // =====================================
  // HHGS PWA AUTO UPDATE
  // =====================================

  if ("serviceWorker" in navigator) {

    let refreshing = false;

    // New Service Worker activate hone par page reload
    navigator.serviceWorker.addEventListener("controllerchange", () => {

      if (refreshing) return;

      refreshing = true;

      console.log("HHGS: New version activated. Reloading...");

      window.location.reload();

    });

    window.addEventListener("load", async () => {

      try {

        const reg = await navigator.serviceWorker.register(
          "/service-worker.js",
          {
            updateViaCache: "none"
          }
        );

        console.log("HHGS PWA Ready:", reg.scope);

        // Update listener FIRST
        reg.addEventListener("updatefound", () => {

          const newWorker = reg.installing;

          if (!newWorker) return;

          console.log("HHGS: New update downloading...");

          newWorker.addEventListener("statechange", () => {

            console.log("HHGS SW State:", newWorker.state);

            if (
              newWorker.state === "installed" &&
              navigator.serviceWorker.controller
            ) {

              console.log("HHGS: Activating new version...");

              newWorker.postMessage("SKIP_WAITING");

            }

          });

        });

        // Check latest version
        await reg.update();

      } catch (err) {

        console.error("HHGS PWA Error:", err);

      }

    });

  }





// ======================================
// HHGS LIVE VISITOR HEARTBEAT
// Website + Installed PWA
// ======================================

(() => {
    "use strict";

    const VISITOR_KEY = "hhgs_analytics_visitor_v1";
    const HEARTBEAT_INTERVAL = 30 * 1000;

    function getVisitorId() {
        try {
            let visitorId = localStorage.getItem(VISITOR_KEY);

            if (
                !visitorId ||
                !/^[a-f0-9-]{36}$/i.test(visitorId)
            ) {
                visitorId = crypto.randomUUID();
                localStorage.setItem(VISITOR_KEY, visitorId);
            }

            return visitorId;
        } catch (error) {
            console.error("Visitor ID Error:", error);
            return null;
        }
    }

    const visitorId = getVisitorId();

    if (!visitorId) return;

    let heartbeatRunning = false;

    async function sendHeartbeat() {
        if (
            document.visibilityState !== "visible" ||
            heartbeatRunning
        ) {
            return;
        }

        heartbeatRunning = true;

        try {
            await fetch("/analytics/heartbeat", {
                method: "POST",
                credentials: "same-origin",
                cache: "no-store",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify({
                    visitorId,
                    path: location.pathname
                })
            });

        } catch (error) {
            console.warn(
                "HHGS Heartbeat Error:",
                error.message
            );

        } finally {
            heartbeatRunning = false;
        }
    }

    // First heartbeat immediately
    sendHeartbeat();

    // Repeat every 30 seconds
    const heartbeatTimer = setInterval(
        sendHeartbeat,
        HEARTBEAT_INTERVAL
    );

    // When customer returns to the page
    document.addEventListener(
        "visibilitychange",
        () => {
            if (document.visibilityState === "visible") {
                sendHeartbeat();
            }
        }
    );

    // Clean up when page is being closed
    window.addEventListener("pagehide", () => {
        clearInterval(heartbeatTimer);
    });

    console.log("HHGS Live Visitor Tracking Active");

})();


})();

