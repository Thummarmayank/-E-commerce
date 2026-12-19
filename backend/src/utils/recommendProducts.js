import Fuse from "fuse.js";
import { parseBudget } from "./parseBudget.js";

const STOP_WORDS = new Set([
  "a", "an", "and", "any", "are", "available", "buy", "can", "do", "find", "for", "have", "help", "how",
  "i", "in", "is", "item", "looking", "me", "my", "need", "of", "please", "product",
  "nee", "recommend", "show", "some", "something", "suggest", "the", "to", "want", "with", "you",
  "what", "when", "where", "why",
]);

const NEEDS = [
  { pattern: /dry skin|moisturi[sz]/, terms: ["lotion", "moisturizer", "skin care"] },
  { pattern: /oily skin|acne/, terms: ["cleanser", "face wash", "skin care"] },
  { pattern: /low battery|battery.*low|charge my|charging/, terms: ["charger", "power bank", "cable"] },
  { pattern: /run(?:ning)?|jogging/, terms: ["running shoes", "sneakers"] },
  { pattern: /cook(?:ing)?/, terms: ["kitchen", "pan", "cookware"] },
  { pattern: /sleep|back pain/, terms: ["pillow", "mattress"] },
  { pattern: /gift/, terms: ["watch", "fragrance", "accessories"] },
];

const normalize = (value) => value.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

const requestedShoeCategories = (request) => {
  if (!/\b(?:shoes?|sneakers?|footwear|running|jogging)\b/.test(request)) return null;
  const forMen = /\b(?:men|mens|man|male)\b/.test(request);
  const forWomen = /\b(?:women|womens|woman|female|ladies|lady)\b/.test(request);
  return ["footwear", ...(!forWomen || forMen ? ["mens shoes"] : []), ...(!forMen || forWomen ? ["womens shoes"] : [])];
};

const recommendProducts = (products, query) => {
  const { maxPrice, request: requestWithoutBudget } = parseBudget(query);
  const request = normalize(requestWithoutBudget);
  const terms = [...new Set(request.split(" ").filter((word) => word.length > 2 && !STOP_WORDS.has(word)))];
  const needTerms = NEEDS.filter(({ pattern }) => pattern.test(request)).flatMap(({ terms: aliases }) => aliases);

  if (!terms.length && !needTerms.length) {
    if (maxPrice !== null) {
      const affordable = products
        .filter((product) => Number(product.countInStock) > 0 && Number(product.price) <= maxPrice)
        .sort((a, b) => Number(a.price) - Number(b.price) || a.title.localeCompare(b.title))
        .slice(0, 3);
      return {
        message: affordable.length
          ? `Here are available products under Rs ${maxPrice.toLocaleString("en-IN")}. Tell me a category to narrow them down.`
          : `I couldn't find available products under Rs ${maxPrice.toLocaleString("en-IN")}.`,
        products: affordable,
        unavailable: null,
      };
    }
    return { message: "Tell me what product you need or what you want it for.", products: [], unavailable: null };
  }

  const isPhoneAccessory = /charger|charging|cable|case|power bank|accessor|battery/.test(request);
  const requestedCategories = /phone|smartphone|mobile/.test(request) && !isPhoneAccessory
    ? ["smartphones"]
    : isPhoneAccessory
      ? ["mobile accessories"]
      : requestedShoeCategories(request);
  const candidates = requestedCategories
    ? products.filter((product) => requestedCategories.includes(normalize(product.category)))
    : products;
  const anchors = [...terms, ...needTerms].map(normalize);
  const anchored = candidates.filter((product) => {
    const text = normalize(`${product.title} ${product.category} ${product.description}`);
    return anchors.some((term) => text.includes(term));
  });
  const searchPool = anchored.length ? anchored : candidates;

  const fuse = new Fuse(searchPool, {
    keys: [{ name: "title", weight: 0.65 }, { name: "category", weight: 0.2 }, { name: "description", weight: 0.15 }],
    includeScore: true,
    ignoreLocation: true,
    threshold: 0.4,
  });
  const scores = new Map();
  const addMatches = (term, weight) => {
    for (const { item, score } of fuse.search(term, { limit: 30 })) {
      if (!anchored.length && score > 0.2) continue;
      scores.set(String(item._id), (scores.get(String(item._id)) || 0) + (1 - score) * weight);
    }
  };

  for (const term of terms) addMatches(term, 1);
  for (const term of needTerms) addMatches(term, 0.7);
  if (terms.length > 1) addMatches(terms.join(" "), 1.5);

  const ranked = searchPool
    .filter((product) => scores.has(String(product._id)))
    .sort((a, b) => {
      const exactBoost = (product) => request.includes(normalize(product.title)) ? 4 : 0;
      return scores.get(String(b._id)) + exactBoost(b) - scores.get(String(a._id)) - exactBoost(a);
    });

  const top = ranked[0];
  if (!top) {
    return { message: "I couldn't find a close match. Try a product name or category.", products: [], unavailable: null };
  }

  const withinBudget = (product) => maxPrice === null || Number(product.price) <= maxPrice;
  const available = ranked.filter((product) => Number(product.countInStock) > 0 && withinBudget(product));

  if (Number(top.countInStock) <= 0) {
    const sameCategory = products.filter((product) =>
      product._id !== top._id && product.category === top.category && Number(product.countInStock) > 0 && withinBudget(product)
    );
    const alternatives = [...available.filter((product) => product.category === top.category), ...sameCategory]
      .filter((product, index, list) => list.findIndex((candidate) => String(candidate._id) === String(product._id)) === index)
      .slice(0, 3);
    return {
      message: alternatives.length
        ? `${top.title} is out of stock. These similar items are available.`
        : `${top.title} is out of stock, and I couldn't find an available alternative right now.`,
      products: alternatives,
      unavailable: top,
    };
  }

  return {
    message: available.length
      ? `Here are available products${maxPrice !== null ? ` under Rs ${maxPrice.toLocaleString("en-IN")}` : ""} that match your request.`
      : "I found related products, but none are available within that price range.",
    products: available.slice(0, 3),
    unavailable: null,
  };
};

export { recommendProducts, requestedShoeCategories };
