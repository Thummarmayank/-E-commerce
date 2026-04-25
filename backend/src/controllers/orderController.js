import Order from "../models/Order.js";
import Product from "../models/Product.js";

const ORDER_STATUSES = ["Pending", "Accepted", "Paid", "Shipped", "Delivered", "Cancelled", "Returned"];
const TERMINAL_STATUSES = new Set(["Cancelled", "Returned"]);
const CUSTOMER_REQUEST_TYPES = new Set(["cancel", "return"]);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PERSON_NAME_PATTERN = /^[A-Za-z][A-Za-z\s.'-]{1,59}$/;
const PLACE_PATTERN = /^[A-Za-z][A-Za-z\s.'-]{1,49}$/;
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\s-]{3,9}$/;
const PHONE_NUMBER_PATTERN = /^\+?[1-9]\d{9,14}$/;

const ADMIN_STATUS_TRANSITIONS = {
  Pending: new Set(["Accepted", "Cancelled"]),
  Accepted: new Set(["Shipped", "Cancelled"]),
  Paid: new Set(["Shipped", "Cancelled"]),
  Shipped: new Set(["Delivered"]),
  Delivered: new Set(["Returned"]),
  Cancelled: new Set(),
  Returned: new Set(),
};

const SHIPPING_THRESHOLD = 799;
const SHIPPING_FEE = 49;
const TAX_RATE = 0.18;
const DEFAULT_ESTIMATED_DELIVERY_DAYS = 7;
const MAX_ESTIMATED_DELIVERY_DAYS = 15;

const roundCurrency = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const normalizeText = (value = "") => value.trim().replace(/\s+/g, " ");
const normalizeEmail = (value = "") => value.trim().toLowerCase();
const normalizePhoneNumber = (value = "") => value.trim().replace(/[\s()-]/g, "");

const aggregateQtyByProduct = (items) => {
  const qtyByProduct = new Map();

  for (const item of items) {
    const productId = String(item?.product || "").trim();
    const qty = Math.floor(Number(item?.qty));

    if (!productId || !Number.isInteger(qty) || qty < 1) {
      return null;
    }

    qtyByProduct.set(productId, (qtyByProduct.get(productId) || 0) + qty);
  }

  return qtyByProduct;
};

const validateShippingAddress = (shippingAddress) => {
  const sanitized = {
    fullName: normalizeText(shippingAddress?.fullName),
    address: normalizeText(shippingAddress?.address),
    city: normalizeText(shippingAddress?.city),
    postalCode: normalizeText(shippingAddress?.postalCode),
    country: normalizeText(shippingAddress?.country),
    phoneNumber: normalizePhoneNumber(shippingAddress?.phoneNumber),
  };

  if (!sanitized.fullName || !sanitized.address || !sanitized.city || !sanitized.postalCode || !sanitized.country || !sanitized.phoneNumber) {
    return { ok: false, message: "Shipping address is incomplete" };
  }

  if (!PERSON_NAME_PATTERN.test(sanitized.fullName)) {
    return { ok: false, message: "Enter a valid full name." };
  }

  if (sanitized.address.length < 5) {
    return { ok: false, message: "Enter a valid address." };
  }

  if (!PLACE_PATTERN.test(sanitized.city)) {
    return { ok: false, message: "Enter a valid city name." };
  }

  if (!POSTAL_CODE_PATTERN.test(sanitized.postalCode)) {
    return { ok: false, message: "Enter a valid PIN / postal code." };
  }

  if (!PLACE_PATTERN.test(sanitized.country)) {
    return { ok: false, message: "Enter a valid country name." };
  }

  if (!PHONE_NUMBER_PATTERN.test(sanitized.phoneNumber)) {
    return { ok: false, message: "Enter a valid phone number." };
  }

  return { ok: true, value: sanitized };
};

const calculateEstimatedDeliveryDate = (days, fromDate = new Date()) => {
  const base = new Date(fromDate);
  base.setHours(0, 0, 0, 0);
  base.setDate(base.getDate() + days);
  return base;
};

const parseDeliveryDays = (value) => {
  const parsed = Math.floor(Number(value));

  if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_ESTIMATED_DELIVERY_DAYS) {
    return null;
  }

  return parsed;
};

const clearCustomerRequest = (order) => {
  order.customerRequest = {
    type: "none",
    message: "",
    createdAt: null,
  };
};

const hydrateAdminOrder = async (order) => {
  await order.populate("user", "name email");
  return order;
};

const revertStockAdjustments = async (adjustedProducts) => {
  if (adjustedProducts.length === 0) {
    return;
  }

  await Promise.all(
    adjustedProducts.map(({ id, qty }) =>
      Product.findByIdAndUpdate(id, {
        $inc: { countInStock: qty },
      })
    )
  );
};

const decrementStockForItems = async (items) => {
  const qtyByProduct = aggregateQtyByProduct(items);

  if (!qtyByProduct) {
    return { ok: false, status: 400, message: "Invalid order item quantity" };
  }

  const adjustedProducts = [];

  for (const [productId, qty] of qtyByProduct.entries()) {
    const updated = await Product.findOneAndUpdate(
      { _id: productId, countInStock: { $gte: qty } },
      { $inc: { countInStock: -qty } },
      { new: true }
    );

    if (!updated) {
      await revertStockAdjustments(adjustedProducts);
      return {
        ok: false,
        status: 409,
        message: "Stock changed while accepting order. Please refresh and try again.",
      };
    }

    adjustedProducts.push({ id: productId, qty });
  }

  return { ok: true };
};

const incrementStockForItems = async (items) => {
  const qtyByProduct = aggregateQtyByProduct(items);

  if (!qtyByProduct) {
    return;
  }

  await Promise.all(
    Array.from(qtyByProduct.entries()).map(([productId, qty]) =>
      Product.findByIdAndUpdate(productId, {
        $inc: { countInStock: qty },
      })
    )
  );
};

const createOrder = async (req, res) => {
  const { items, shippingAddress, paymentMethod } = req.body;

  if (req.user?.role === "admin") {
    return res.status(403).json({ message: "Admin can view items only and cannot place orders." });
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: "No order items" });
  }

  const shippingValidation = validateShippingAddress(shippingAddress);
  if (!shippingValidation.ok) {
    return res.status(400).json({ message: shippingValidation.message });
  }

  const requestedQtyByProduct = aggregateQtyByProduct(items);
  if (!requestedQtyByProduct) {
    return res.status(400).json({ message: "Invalid order item quantity" });
  }

  const productIds = Array.from(requestedQtyByProduct.keys());
  const products = await Product.find({ _id: { $in: productIds } });

  if (products.length !== productIds.length) {
    return res.status(400).json({ message: "One or more products no longer exist" });
  }

  const productById = new Map(products.map((product) => [product._id.toString(), product]));

  for (const [productId, requestedQty] of requestedQtyByProduct.entries()) {
    const product = productById.get(productId);

    if (!product || product.countInStock < requestedQty) {
      const title = product?.title || "Product";
      const available = product?.countInStock ?? 0;
      return res
        .status(400)
        .json({ message: `${title} has only ${available} left in stock. Please update your cart.` });
    }
  }

  const safeItems = items.map((item) => {
    const product = productById.get(String(item.product).trim());
    const qty = Math.floor(Number(item.qty));

    return {
      product: product._id,
      title: product.title,
      qty,
      image: product.image,
      price: product.price,
    };
  });

  const itemsPrice = safeItems.reduce((acc, item) => acc + item.price * item.qty, 0);
  const shippingPrice = itemsPrice >= SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const taxPrice = itemsPrice * TAX_RATE;
  const totalPrice = roundCurrency(itemsPrice + shippingPrice + taxPrice);

  const estimatedDeliveryDays = DEFAULT_ESTIMATED_DELIVERY_DAYS;
  const estimatedDeliveryDate = calculateEstimatedDeliveryDate(estimatedDeliveryDays);

  const normalizedUserEmail = normalizeEmail(req.user?.email);
  const order = await Order.create({
    user: req.user._id,
    items: safeItems,
    customerSnapshot: {
      name: normalizeText(req.user?.name) || shippingValidation.value.fullName,
      email: EMAIL_PATTERN.test(normalizedUserEmail) ? normalizedUserEmail : "",
    },
    shippingAddress: shippingValidation.value,
    paymentMethod: paymentMethod || "Cash on Delivery",
    totalPrice,
    status: "Pending",
    estimatedDeliveryDays,
    estimatedDeliveryDate,
    deliveredAt: null,
    customerRequest: {
      type: "none",
      message: "",
      createdAt: null,
    },
    stockDeducted: false,
  });

  return res.status(201).json(order);
};

const getMyOrders = async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  return res.status(200).json(orders);
};

const getAllOrders = async (_req, res) => {
  const orders = await Order.find({})
    .populate("user", "name email")
    .sort({ createdAt: -1 });

  return res.status(200).json(orders);
};

const updateOrderStatus = async (req, res) => {
  const { status } = req.body;

  if (!status || !ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ message: "Invalid order status" });
  }

  const order = await Order.findById(req.params.id);

  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  if (order.status === status) {
    const hydratedOrder = await hydrateAdminOrder(order);
    return res.status(200).json(hydratedOrder);
  }

  if (TERMINAL_STATUSES.has(order.status)) {
    return res.status(400).json({ message: `Order already ${order.status}. Final status cannot be changed.` });
  }

  const allowedNextStatuses = ADMIN_STATUS_TRANSITIONS[order.status] || new Set();

  if (!allowedNextStatuses.has(status)) {
    return res.status(400).json({ message: `Cannot move order from ${order.status} to ${status}.` });
  }

  if (status === "Accepted" && !order.stockDeducted) {
    const stockResult = await decrementStockForItems(order.items);

    if (!stockResult.ok) {
      return res.status(stockResult.status).json({ message: stockResult.message });
    }

    order.stockDeducted = true;
  }

  if (status === "Cancelled" && order.stockDeducted) {
    await incrementStockForItems(order.items);
    order.stockDeducted = false;
  }

  if (status === "Returned" && order.stockDeducted) {
    await incrementStockForItems(order.items);
    order.stockDeducted = false;
  }

  if (status === "Delivered" && !order.deliveredAt) {
    order.deliveredAt = new Date();
  }

  if (status === "Returned") {
    clearCustomerRequest(order);
  }

  if (status === "Cancelled") {
    clearCustomerRequest(order);
  }

  order.status = status;
  const updatedOrder = await order.save();
  await hydrateAdminOrder(updatedOrder);

  return res.status(200).json(updatedOrder);
};

const updateDeliveryEstimate = async (req, res) => {
  const deliveryDays = parseDeliveryDays(req.body?.estimatedDeliveryDays);

  if (!deliveryDays) {
    return res
      .status(400)
      .json({ message: `Estimated delivery days must be between 1 and ${MAX_ESTIMATED_DELIVERY_DAYS}.` });
  }

  const order = await Order.findById(req.params.id);

  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  if (["Delivered", "Cancelled", "Returned"].includes(order.status)) {
    return res.status(400).json({ message: "Cannot update delivery duration after order delivery or closure." });
  }

  order.estimatedDeliveryDays = deliveryDays;
  order.estimatedDeliveryDate = calculateEstimatedDeliveryDate(deliveryDays, order.createdAt || new Date());

  const updatedOrder = await order.save();
  await hydrateAdminOrder(updatedOrder);

  return res.status(200).json(updatedOrder);
};

const requestOrderAction = async (req, res) => {
  if (req.user?.role === "admin") {
    return res.status(403).json({ message: "Admin accounts cannot send customer order requests." });
  }

  const { type, message } = req.body;

  if (!type || !CUSTOMER_REQUEST_TYPES.has(type)) {
    return res.status(400).json({ message: "Invalid request type. Use cancel or return." });
  }

  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });

  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  if (type === "cancel") {
    if (!["Pending", "Accepted", "Paid", "Shipped"].includes(order.status)) {
      return res.status(400).json({ message: "Cancellation request is allowed only before delivery." });
    }
  }

  if (type === "return") {
    if (order.status !== "Delivered") {
      return res.status(400).json({ message: "Return request is allowed only after delivery." });
    }
  }

  if (order.customerRequest?.type === type) {
    return res.status(400).json({ message: `A ${type} request is already sent for this order.` });
  }

  const safeMessage = typeof message === "string" ? message.trim().slice(0, 300) : "";

  order.customerRequest = {
    type,
    message: safeMessage,
    createdAt: new Date(),
  };

  const updatedOrder = await order.save();

  return res.status(200).json(updatedOrder);
};

export {
  ORDER_STATUSES,
  createOrder,
  getAllOrders,
  getMyOrders,
  requestOrderAction,
  updateDeliveryEstimate,
  updateOrderStatus,
};