import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const deliveryProfileSchema = new mongoose.Schema(
  {
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    addressLine: {
      type: String,
      trim: true,
      default: "",
    },
    city: {
      type: String,
      trim: true,
      default: "",
    },
    postalCode: {
      type: String,
      trim: true,
      default: "",
    },
    vehicleNumber: {
      type: String,
      trim: true,
      default: "",
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phoneNumber: {
      type: String,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    role: {
      type: String,
      enum: ["customer", "admin", "delivery_partner"],
      default: "customer",
    },
    deliveryProfile: {
      type: deliveryProfileSchema,
      default: null,
    },
  },
  { timestamps: true }
);

userSchema.index({ phoneNumber: 1 }, { unique: true, sparse: true });

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) {
    next();
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function matchPassword(plainTextPassword) {
  return bcrypt.compare(plainTextPassword, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;
