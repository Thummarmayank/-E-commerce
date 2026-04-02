import Product from "../models/Product.js";

const buildSort = (sort) => {
  switch (sort) {
    case "price_asc":
      return { price: 1 };
    case "price_desc":
      return { price: -1 };
    case "title_asc":
      return { title: 1 };
    case "rating_desc":
      return { rating: -1 };
    default:
      return { createdAt: -1 };
  }
};

const getProducts = async (req, res) => {
  const {
    keyword = "",
    category = "all",
    sort = "latest",
    minPrice,
    maxPrice,
    page = 1,
    limit = 8,
  } = req.query;

  const parsedPage = Math.max(Number(page) || 1, 1);
  const parsedLimit = Math.max(Number(limit) || 8, 1);

  const query = {};

  if (keyword) {
    query.title = {
      $regex: keyword,
      $options: "i",
    };
  }

  if (category && category !== "all") {
    query.category = category;
  }

  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = Number(minPrice);
    if (maxPrice) query.price.$lte = Number(maxPrice);
  }

  const total = await Product.countDocuments(query);
  const pages = Math.max(Math.ceil(total / parsedLimit), 1);

  const products = await Product.find(query)
    .sort(buildSort(sort))
    .skip((parsedPage - 1) * parsedLimit)
    .limit(parsedLimit);

  return res.status(200).json({
    products,
    page: parsedPage,
    pages,
    total,
  });
};

const getCategories = async (_req, res) => {
  const categories = await Product.distinct("category");
  return res.status(200).json(categories.sort());
};

const getProductById = async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  return res.status(200).json(product);
};

const parseNumber = (value, fallback) => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return fallback;
  }

  return parsed;
};

const createProduct = async (req, res) => {
  const { title, description, price, category, image, countInStock, rating, numReviews } = req.body;

  if (!title || !description || price === undefined || !category || !image) {
    return res.status(400).json({ message: "Missing required product fields" });
  }

  const parsedPrice = Number(price);
  const parsedStock = parseNumber(countInStock, 0);
  const parsedRating = parseNumber(rating, 0);
  const parsedReviews = parseNumber(numReviews, 0);

  if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
    return res.status(400).json({ message: "Price must be a positive number" });
  }

  if (parsedStock < 0) {
    return res.status(400).json({ message: "Stock cannot be negative" });
  }

  const product = await Product.create({
    title,
    description,
    price: parsedPrice,
    category,
    image,
    countInStock: parsedStock,
    rating: parsedRating,
    numReviews: parsedReviews,
  });

  return res.status(201).json(product);
};

const updateProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  const { title, description, price, category, image, countInStock, rating, numReviews } = req.body;

  const parsedPrice = parseNumber(price, product.price);
  const parsedStock = parseNumber(countInStock, product.countInStock);
  const parsedRating = parseNumber(rating, product.rating);
  const parsedReviews = parseNumber(numReviews, product.numReviews);

  if (parsedPrice < 0) {
    return res.status(400).json({ message: "Price cannot be negative" });
  }

  if (parsedStock < 0) {
    return res.status(400).json({ message: "Stock cannot be negative" });
  }

  product.title = title ?? product.title;
  product.description = description ?? product.description;
  product.price = parsedPrice;
  product.category = category ?? product.category;
  product.image = image ?? product.image;
  product.countInStock = parsedStock;
  product.rating = parsedRating;
  product.numReviews = parsedReviews;

  const updatedProduct = await product.save();
  return res.status(200).json(updatedProduct);
};

const deleteProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  await product.deleteOne();
  return res.status(200).json({ message: "Product removed" });
};

export {
  createProduct,
  deleteProduct,
  getCategories,
  getProductById,
  getProducts,
  updateProduct,
};
