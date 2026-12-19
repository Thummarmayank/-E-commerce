import Product from "../models/Product.js";
import { recommendProducts } from "../utils/recommendProducts.js";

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
  const parsedLimit = Math.min(Math.max(Number(limit) || 8, 1), 100);
  const parsedMinPrice = minPrice !== undefined && minPrice !== "" ? Number(minPrice) : null;
  const parsedMaxPrice = maxPrice !== undefined && maxPrice !== "" ? Number(maxPrice) : null;

  if ((parsedMinPrice !== null && (!Number.isFinite(parsedMinPrice) || parsedMinPrice < 0)) || (parsedMaxPrice !== null && (!Number.isFinite(parsedMaxPrice) || parsedMaxPrice < 0))) {
    return res.status(400).json({ message: "Price filters must be positive numbers" });
  }

  if (parsedMinPrice !== null && parsedMaxPrice !== null && parsedMinPrice > parsedMaxPrice) {
    return res.status(400).json({ message: "Minimum price cannot be greater than maximum price" });
  }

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
    if (parsedMinPrice !== null) query.price.$gte = parsedMinPrice;
    if (parsedMaxPrice !== null) query.price.$lte = parsedMaxPrice;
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

const getRecommendations = async (req, res) => {
  const query = String(req.query.q || "").trim();
  if (!query || query.length > 250) {
    return res.status(400).json({ message: "Enter a request of up to 250 characters" });
  }

  const products = await Product.find().select("title description category price image countInStock").lean();
  return res.status(200).json(recommendProducts(products, query));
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
  if (!Number.isFinite(parsed)) {
    return Number.NaN;
  }

  return parsed;
};

const isFiniteNumber = (value) => Number.isFinite(Number(value));
const isWholeNumber = (value) => Number.isInteger(Number(value));

const validateProductNumbers = ({ price, countInStock, rating, numReviews }) => {
  if (!isFiniteNumber(price) || Number(price) < 0) {
    return "Price must be a positive number";
  }

  if (!isWholeNumber(countInStock) || Number(countInStock) < 0) {
    return "Stock must be a whole number";
  }

  if (!isFiniteNumber(rating) || Number(rating) < 0 || Number(rating) > 5) {
    return "Rating must be between 0 and 5";
  }

  if (!isWholeNumber(numReviews) || Number(numReviews) < 0) {
    return "Number of reviews must be a whole number";
  }

  return "";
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

  const numberValidationMessage = validateProductNumbers({
    price: parsedPrice,
    countInStock: parsedStock,
    rating: parsedRating,
    numReviews: parsedReviews,
  });
  if (numberValidationMessage) {
    return res.status(400).json({ message: numberValidationMessage });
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

  const numberValidationMessage = validateProductNumbers({
    price: parsedPrice,
    countInStock: parsedStock,
    rating: parsedRating,
    numReviews: parsedReviews,
  });
  if (numberValidationMessage) {
    return res.status(400).json({ message: numberValidationMessage });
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
  getRecommendations,
  updateProduct,
};
