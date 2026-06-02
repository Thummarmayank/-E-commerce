import { useEffect, useMemo, useState } from "react";
import ProductCard from "../components/ProductCard";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import { formatCurrency, formatCurrencyRange } from "../../utils/currency";
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } from "../../utils/pricing";

const DEFAULT_FILTERS = {
  keyword: "",
  category: "all",
  sort: "latest",
  minPrice: "",
  maxPrice: "",
  page: 1,
};

function HomePage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [keywordInput, setKeywordInput] = useState("");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [categories, setCategories] = useState([]);
  const [productsData, setProductsData] = useState({
    products: [],
    page: 1,
    pages: 1,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { addToCart, items } = useCart();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data } = await api.get("/products/categories");
        setCategories(data);
      } catch (_err) {
        setCategories([]);
      }
    };

    fetchCategories();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError("");

      try {
        const params = {
          page: filters.page,
          sort: filters.sort,
          limit: 8,
        };

        if (filters.keyword) params.keyword = filters.keyword;
        if (filters.category !== "all") params.category = filters.category;
        if (filters.minPrice) params.minPrice = filters.minPrice;
        if (filters.maxPrice) params.maxPrice = filters.maxPrice;

        const { data } = await api.get("/products", { params });
        setProductsData(data);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load products");
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [filters]);

  const cartQtyByProduct = useMemo(() => {
    return items.reduce((acc, item) => {
      acc[item.product] = item.qty;
      return acc;
    }, {});
  }, [items]);

  const resultText = useMemo(() => {
    if (loading) return "Loading products...";
    if (!productsData.total) return "No products found.";
    return `${productsData.total} products available`;
  }, [loading, productsData.total]);

  const activeFilterCount = useMemo(() => {
    const keywordFilter = filters.keyword ? 1 : 0;
    const categoryFilter = filters.category !== "all" ? 1 : 0;
    const priceFilter = filters.minPrice || filters.maxPrice ? 1 : 0;
    return keywordFilter + categoryFilter + priceFilter;
  }, [filters.category, filters.keyword, filters.maxPrice, filters.minPrice]);

  const appliedChips = useMemo(() => {
    const chips = [];

    if (filters.keyword) {
      chips.push({ id: "keyword", label: `Search: ${filters.keyword}` });
    }

    if (filters.category !== "all") {
      chips.push({ id: "category", label: `Category: ${filters.category}` });
    }

    if (filters.minPrice || filters.maxPrice) {
      chips.push({ id: "price", label: `Price: ${formatCurrencyRange(filters.minPrice, filters.maxPrice)}` });
    }

    return chips;
  }, [filters.category, filters.keyword, filters.maxPrice, filters.minPrice]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    updateFilter("keyword", keywordInput.trim());
  };

  const applyPrice = () => {
    const minValue = minPriceInput.trim();
    const maxValue = maxPriceInput.trim();
    const parsedMin = minValue ? Number(minValue) : null;
    const parsedMax = maxValue ? Number(maxValue) : null;

    if ((parsedMin !== null && (!Number.isFinite(parsedMin) || parsedMin < 0)) || (parsedMax !== null && (!Number.isFinite(parsedMax) || parsedMax < 0))) {
      setError("Price filters must be positive numbers.");
      return;
    }

    if (parsedMin !== null && parsedMax !== null && parsedMin > parsedMax) {
      setError("Minimum price cannot be greater than maximum price.");
      return;
    }

    setError("");
    setFilters((prev) => ({
      ...prev,
      minPrice: minValue,
      maxPrice: maxValue,
      page: 1,
    }));
  };

  const clearFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setKeywordInput("");
    setMinPriceInput("");
    setMaxPriceInput("");
  };

  const clearChip = (chipId) => {
    if (chipId === "keyword") {
      setKeywordInput("");
      updateFilter("keyword", "");
      return;
    }

    if (chipId === "category") {
      updateFilter("category", "all");
      return;
    }

    if (chipId === "price") {
      setMinPriceInput("");
      setMaxPriceInput("");
      setFilters((prev) => ({ ...prev, minPrice: "", maxPrice: "", page: 1 }));
    }
  };

  const scrollToProducts = () => {
    document.getElementById("catalog-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="home-page">
      <div className="hero-card">
        <p className="eyebrow">NovaMart express catalog</p>
        <h1>Shop daily essentials with clearer delivery, stock, and checkout confidence.</h1>
        <p>
          Explore fashion, accessories, and electronics with transparent rupee pricing, doorstep-friendly checkout, and dispatch updates made for Indian shoppers.
        </p>
        <div className="hero-chip-row">
          <span className="hero-chip">Cash on Delivery available</span>
          <span className="hero-chip">Shipping from {formatCurrency(SHIPPING_FEE)}</span>
          <span className="hero-chip">Free delivery above {formatCurrency(FREE_SHIPPING_THRESHOLD)}</span>
        </div>
        <div className="hero-cta-row">
          <button type="button" onClick={scrollToProducts}>
            Explore products
          </button>
          <p className="hero-stat">{productsData.total || "40+"} curated picks ready to ship this week</p>
        </div>
      </div>

      <div className="trust-grid" aria-label="Store benefits">
        <article className="trust-card">
          <span className="trust-kicker">Live stock</span>
          <h3>Know what is ready before checkout</h3>
          <p className="status-text">Cart items are checked again before order placement so changed price or stock is not hidden.</p>
        </article>
        <article className="trust-card">
          <span className="trust-kicker">Order tracking</span>
          <h3>Follow every order step</h3>
          <p className="status-text">Customers can see a simple timeline from pending to delivery in their orders page.</p>
        </article>
        <article className="trust-card">
          <span className="trust-kicker">Admin ready</span>
          <h3>Low-stock products stand out</h3>
          <p className="status-text">Store managers get clear inventory alerts before popular products disappear.</p>
        </article>
      </div>

      <div className="market-strip" aria-label="Popular shopping lanes">
        <p className="market-strip-title">Popular shopping lanes</p>
        <div className="market-strip-pills">
          <span>New arrivals</span>
          <span>Budget picks</span>
          <span>Top rated</span>
          <span>Free shipping goal</span>
          <span>Cash on Delivery</span>
        </div>
      </div>

      <div className="filters-card">
        <form className="search-form" onSubmit={handleSearchSubmit}>
          <input
            type="text"
            placeholder="Search products"
            value={keywordInput}
            onChange={(event) => setKeywordInput(event.target.value)}
          />
          <button type="submit">Search</button>
        </form>

        <div className="chip-row">
          <button
            className={filters.category === "all" ? "chip active" : "chip"}
            onClick={() => updateFilter("category", "all")}
            type="button"
          >
            All
          </button>
          {categories.map((category) => (
            <button
              key={category}
              className={filters.category === category ? "chip active" : "chip"}
              onClick={() => updateFilter("category", category)}
              type="button"
            >
              {category}
            </button>
          ))}
        </div>

        <div className="controls-row">
          <label>
            Sort by
            <select value={filters.sort} onChange={(event) => updateFilter("sort", event.target.value)}>
              <option value="latest">Latest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="title_asc">Title: A to Z</option>
              <option value="rating_desc">Best Rating</option>
            </select>
          </label>

          <label>
            Min price (INR)
            <input
              type="number"
              min="0"
              value={minPriceInput}
              onChange={(event) => setMinPriceInput(event.target.value)}
              placeholder="0"
            />
          </label>

          <label>
            Max price (INR)
            <input
              type="number"
              min="0"
              value={maxPriceInput}
              onChange={(event) => setMaxPriceInput(event.target.value)}
              placeholder="5000"
            />
          </label>

          <button type="button" onClick={applyPrice}>
            Apply price
          </button>
          <button type="button" className="button-link secondary" onClick={clearFilters}>
            Reset
          </button>
        </div>

        {appliedChips.length > 0 && (
          <div className="applied-filter-row">
            {appliedChips.map((chip) => (
              <button key={chip.id} type="button" className="applied-chip" onClick={() => clearChip(chip.id)}>
                {chip.label}
                <span aria-hidden="true">x</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="results-row">
        <p className="status-text">{resultText}</p>
        {activeFilterCount > 0 && <p className="active-filter-pill">{activeFilterCount} active filters</p>}
        {error && <p className="error">{error}</p>}
      </div>

      {loading && !error && (
        <div className="product-grid" id="catalog-grid">
          {Array.from({ length: 8 }, (_, index) => (
            <article key={index} className="product-card skeleton-card" aria-hidden="true">
              <div className="skeleton-image" />
              <div className="skeleton-line" />
              <div className="skeleton-line short" />
              <div className="skeleton-line" />
            </article>
          ))}
        </div>
      )}

      {!loading && !error && productsData.products.length > 0 && (
        <div className="product-grid" id="catalog-grid">
          {productsData.products.map((product) => (
            <ProductCard
              key={product._id}
              product={product}
              inCartQty={cartQtyByProduct[product._id] || 0}
              onAddToCart={addToCart}
              isAdmin={isAdmin}
            />
          ))}
        </div>
      )}

      {!loading && !error && productsData.products.length === 0 && (
        <div className="empty-state" id="catalog-grid">
          <h3>No products matched your filters</h3>
          <p>Try removing a category or widening your price range.</p>
          <button type="button" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      )}

      {productsData.pages > 1 && (
        <div className="pagination-row">
          {Array.from({ length: productsData.pages }, (_, index) => index + 1).map((page) => (
            <button
              key={page}
              className={filters.page === page ? "page-btn active" : "page-btn"}
              onClick={() => setFilters((prev) => ({ ...prev, page }))}
              type="button"
            >
              {page}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export default HomePage;
