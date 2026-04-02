import Product from "../models/Product.js";
import User from "../models/User.js";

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

const bootstrapDemoData = async () => {
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@novamart.com").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "admin123";

  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: "Store Admin",
      email: adminEmail,
      password: adminPassword,
      role: "admin",
    });
    console.log(`Bootstrap: created admin user ${adminEmail}`);
  }

  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    await Product.insertMany(sampleProducts);
    console.log(`Bootstrap: inserted ${sampleProducts.length} sample products`);
  }
};

export default bootstrapDemoData;