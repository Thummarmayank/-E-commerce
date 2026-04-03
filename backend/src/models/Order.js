import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    qty: {
      type: Number,
      required: true,
      min: 1,
    },
    image: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  { _id: false }
);

const customerRequestSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["none", "cancel", "return"],
      default: "none",
    },
    message: {
      type: String,
      default: "",
      maxlength: 300,
      trim: true,
    },
    createdAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: [(val) => val.length > 0, "Order items cannot be empty"],
    },
    customerSnapshot: {
      name: { type: String, default: "" },
      email: { type: String, default: "" },
    },
    shippingAddress: {
      fullName: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      postalCode: { type: String, required: true, trim: true },
      country: { type: String, required: true, trim: true },
      phoneNumber: { type: String, trim: true, default: "" },
    },
    paymentMethod: {
      type: String,
      required: true,
      default: "Cash on Delivery",
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ["Pending", "Accepted", "Paid", "Shipped", "Delivered", "Cancelled", "Returned"],
      default: "Pending",
    },
    estimatedDeliveryDays: {
      type: Number,
      min: 1,
      max: 15,
      default: 7,
    },
    estimatedDeliveryDate: {
      type: Date,
      default: null,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    customerRequest: {
      type: customerRequestSchema,
      default: () => ({
        type: "none",
        message: "",
        createdAt: null,
      }),
    },
    stockDeducted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const Order = mongoose.model("Order", orderSchema);

export default Order;