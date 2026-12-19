import { readFile } from "node:fs/promises";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import User from "../models/User.js";

const catalogSeedId = "sample-catalog-120-v1";
const removedGroceryCatalogIds = ["dummyjson:16", "dummyjson:17", "dummyjson:18", "dummyjson:19", "dummyjson:20", "dummyjson:21"];

const sampleProducts = [
  {
    title: "Classic White Sneakers",
    description: "Everyday low-top sneakers with cushioned sole.",
    price: 2999,
    category: "Footwear",
    image:
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80",
    countInStock: 30,
  },
  {
    title: "Minimal Leather Wallet",
    description: "Slim genuine leather wallet with card and cash pockets.",
    price: 899,
    category: "Accessories",
    image:
      "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80",
    countInStock: 50,
  },
  {
    title: "Wireless Headphones",
    description: "Over-ear Bluetooth headphones with 30-hour battery life.",
    price: 5499,
    category: "Electronics",
    image:
      "https://images.unsplash.com/photo-1518444065439-e933c06ce9cd?auto=format&fit=crop&w=900&q=80",
    countInStock: 15,
  },
  {
    title: "Cotton Hoodie",
    description: "Soft brushed fleece hoodie for all-day comfort.",
    price: 1499,
    category: "Apparel",
    image:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
    countInStock: 40,
  },
];

const bootstrapDemoData = async () => {
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@novamart.com").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "admin123";
  const deliveryEmail = (process.env.DELIVERY_PARTNER_EMAIL || "delivery@novamart.com").trim().toLowerCase();
  const deliveryPassword = process.env.DELIVERY_PARTNER_PASSWORD || "delivery123";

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

  const existingDeliveryPartner = await User.findOne({ email: deliveryEmail });
  if (!existingDeliveryPartner) {
    await User.create({
      name: "Demo Rider",
      email: deliveryEmail,
      phoneNumber: "+919900001111",
      password: deliveryPassword,
      role: "delivery_partner",
      deliveryProfile: {
        approvalStatus: "approved",
        addressLine: "Delivery Hub, Nova Street",
        city: "Ahmedabad",
        postalCode: "380001",
        vehicleNumber: "GJ01AB1234",
        reviewedAt: new Date(),
      },
    });
    console.log(`Bootstrap: created delivery partner ${deliveryEmail}`);
  }

  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    await Product.insertMany(sampleProducts);
    console.log(`Bootstrap: inserted ${sampleProducts.length} sample products`);
  }

  const catalogSeeds = mongoose.connection.db.collection("catalog_seeds");
  if (!(await catalogSeeds.findOne({ _id: catalogSeedId }))) {
    const catalog = JSON.parse(await readFile(new URL("../data/catalogProducts.json", import.meta.url), "utf8"));
    const result = await Product.bulkWrite(
      catalog.map((product) => ({
        updateOne: {
          filter: { catalogId: product.catalogId },
          update: { $setOnInsert: product },
          upsert: true,
        },
      }))
    );
    await catalogSeeds.updateOne(
      { _id: catalogSeedId },
      { $setOnInsert: { seededAt: new Date() } },
      { upsert: true }
    );
    console.log(`Bootstrap: inserted ${result.upsertedCount} catalog products`);
  }

  const removedGroceries = await Product.deleteMany({
    catalogId: { $in: removedGroceryCatalogIds },
    category: "Groceries",
  });
  if (removedGroceries.deletedCount > 0) {
    console.log(`Bootstrap: removed ${removedGroceries.deletedCount} grocery catalog products`);
  }
};

export default bootstrapDemoData;
