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

const deliveryPartnerSnapshotSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    name: { type: String, default: "" },
    email: { type: String, default: "" },
    phoneNumber: { type: String, default: "" },
    addressLine: { type: String, default: "" },
    city: { type: String, default: "" },
    postalCode: { type: String, default: "" },
    vehicleNumber: { type: String, default: "" },
  },
  { _id: false }
);

const deliveryAssignmentSchema = new mongoose.Schema(
  {
    partner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    snapshot: {
      type: deliveryPartnerSnapshotSchema,
      default: () => ({
        userId: null,
        name: "",
        email: "",
        phoneNumber: "",
        addressLine: "",
        city: "",
        postalCode: "",
        vehicleNumber: "",
      }),
    },
    status: {
      type: String,
      enum: ["unassigned", "assigned", "accepted", "rejected", "completed"],
      default: "unassigned",
    },
    assignedAt: {
      type: Date,
      default: null,
    },
    respondedAt: {
      type: Date,
      default: null,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },
    rejectedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      default: "",
      trim: true,
      maxlength: 160,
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
      mapUrl: { type: String, trim: true, default: "" },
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
    deliveryAssignment: {
      type: deliveryAssignmentSchema,
      default: () => ({
        partner: null,
        snapshot: {
          userId: null,
          name: "",
          email: "",
          phoneNumber: "",
          addressLine: "",
          city: "",
          postalCode: "",
          vehicleNumber: "",
        },
        status: "unassigned",
        assignedAt: null,
        respondedAt: null,
        acceptedAt: null,
        rejectedAt: null,
        completedAt: null,
        rejectionReason: "",
      }),
    },
  },
  { timestamps: true }
);

const Order = mongoose.model("Order", orderSchema);

export default Order;
