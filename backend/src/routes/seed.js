import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Product from "../models/Product.js";
import User from "../models/User.js";

dotenv.config();

const sampleProducts = [
  {
    title: "Classic White Sneakers",
    description: "Everyday low-top sneakers with cushioned sole.",
    price: 59.99,
    category: "Footwear",
    image:
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80",
    countInStock: 30,
  },
  {
    title: "Minimal Leather Wallet",
    description: "Slim genuine leather wallet with card and cash pockets.",
    price: 24.5,
    category: "Accessories",
    image:
      "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80",
    countInStock: 50,
  },
  {
    title: "Wireless Headphones",
    description: "Over-ear Bluetooth headphones with 30-hour battery life.",
    price: 89,
    category: "Electronics",
    image:
      "https://images.unsplash.com/photo-1518444065439-e933c06ce9cd?auto=format&fit=crop&w=900&q=80",
    countInStock: 15,
  },
  {
    title: "Cotton Hoodie",
    description: "Soft brushed fleece hoodie for all-day comfort.",
    price: 39,
    category: "Apparel",
    image:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
    countInStock: 40,
  },
];

const seedAdmin = async () => {
  const adminEmail = process.env.ADMIN_EMAIL || "admin@novamart.com" || "MAYANK@novamart.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "admin123"|| "Nova@123";
  const normalizedAdminEmail = adminEmail.trim().toLowerCase();

  let admin = await User.findOne({ email: normalizedAdminEmail });

  if (!admin) {
    admin = new User({
      name: "Store Admin",
      email: normalizedAdminEmail,
      password: adminPassword,
      role: "admin",
    });
  } else {
    admin.name = "Store Admin";
    admin.email = normalizedAdminEmail;
    admin.role = "admin";
    admin.password = adminPassword;
  }

  await admin.save();
  return { adminEmail: normalizedAdminEmail, adminPassword };
};

const seed = async () => {
  try {
    await connectDB();
    await Product.deleteMany();
    await Product.insertMany(sampleProducts);

    const { adminEmail, adminPassword } = await seedAdmin();

    console.log("Products seeded successfully");
    console.log(`Admin user ready: ${adminEmail} / ${adminPassword}`);
  } catch (error) {
    console.error("Seed failed:", error.message);
  } finally {
    await mongoose.connection.close();
  }
};

seed();