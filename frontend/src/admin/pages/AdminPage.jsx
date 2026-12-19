import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { formatCurrency } from "../../utils/currency";

const INITIAL_FORM = {
  title: "",
  description: "",
  price: "",
  category: "",
  image: "",
  countInStock: "",
  rating: "0",
  numReviews: "0",
};

const LOW_STOCK_LIMIT = 5;

function AdminPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState("");
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const authHeaders = {
    headers: {
      Authorization: `Bearer ${user.token}`,
    },
  };

  const lowStockProducts = useMemo(() => {
    return products
      .filter((product) => Number(product.countInStock) <= LOW_STOCK_LIMIT)
      .sort((a, b) => Number(a.countInStock) - Number(b.countInStock));
  }, [products]);

  const fetchProducts = async () => {
    setLoadingProducts(true);
    setError("");

    try {
      const { data } = await api.get("/products", {
        params: { page: 1, limit: 100, sort: "latest" },
      });
      const remainingPages = await Promise.all(
        Array.from({ length: Math.max((data.pages || 1) - 1, 0) }, (_, index) =>
          api.get("/products", { params: { page: index + 2, limit: 100, sort: "latest" } })
        )
      );
      setProducts([...(data.products || []), ...remainingPages.flatMap(({ data: page }) => page.products || [])]);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load products");
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleChange = (event) => {
    setFormData((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const resetForm = () => {
    setFormData(INITIAL_FORM);
    setEditingId("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    const payload = {
      ...formData,
      price: Number(formData.price),
      countInStock: Number(formData.countInStock),
      rating: Number(formData.rating || 0),
      numReviews: Number(formData.numReviews || 0),
    };

    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, payload, authHeaders);
        setSuccess("Product updated successfully.");
      } else {
        await api.post("/products", payload, authHeaders);
        setSuccess("Product created successfully.");
      }

      resetForm();
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save product");
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (product) => {
    setEditingId(product._id);
    setError("");
    setSuccess("");
    setFormData({
      title: product.title,
      description: product.description,
      price: String(product.price),
      category: product.category,
      image: product.image,
      countInStock: String(product.countInStock),
      rating: String(product.rating ?? 0),
      numReviews: String(product.numReviews ?? 0),
    });
  };

  const handleDelete = async (productId) => {
    const confirmed = window.confirm("Delete this product?");
    if (!confirmed) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      await api.delete(`/products/${productId}`, authHeaders);
      if (editingId === productId) {
        resetForm();
      }
      setSuccess("Product removed successfully.");
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to remove product");
    }
  };

  return (
    <section className="admin-page">
      <h1 className="page-title">Admin Product Management</h1>
      <p className="status-text">Only admin accounts can create, edit, or delete catalog products.</p>

      {lowStockProducts.length > 0 && (
        <section className="admin-alert-card" aria-label="Low stock products">
          <div>
            <p className="alert-kicker">Stock needs attention</p>
            <h2>{lowStockProducts.length} product{lowStockProducts.length > 1 ? "s" : ""} at or below {LOW_STOCK_LIMIT} units</h2>
          </div>
          <div className="low-stock-list">
            {lowStockProducts.slice(0, 4).map((product) => (
              <button key={product._id} type="button" className="low-stock-chip" onClick={() => startEdit(product)}>
                {product.title}: {product.countInStock}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="admin-layout">
        <form className="form-card admin-form" onSubmit={handleSubmit}>
          <h2>{editingId ? "Edit Product" : "Create Product"}</h2>

          <label>
            Title
            <input type="text" name="title" required value={formData.title} onChange={handleChange} />
          </label>

          <label>
            Description
            <input
              type="text"
              name="description"
              required
              value={formData.description}
              onChange={handleChange}
            />
          </label>

          <label>
            Price (INR)
            <input
              type="number"
              min="0"
              step="0.01"
              name="price"
              required
              value={formData.price}
              onChange={handleChange}
            />
          </label>

          <label>
            Category
            <input type="text" name="category" required value={formData.category} onChange={handleChange} />
          </label>

          <label>
            Image URL
            <input type="url" name="image" required value={formData.image} onChange={handleChange} />
          </label>

          <label>
            Stock
            <input
              type="number"
              min="0"
              name="countInStock"
              required
              value={formData.countInStock}
              onChange={handleChange}
            />
          </label>

          <label>
            Rating
            <input
              type="number"
              min="0"
              max="5"
              step="0.1"
              name="rating"
              value={formData.rating}
              onChange={handleChange}
            />
          </label>

          <label>
            Number of Reviews
            <input
              type="number"
              min="0"
              name="numReviews"
              value={formData.numReviews}
              onChange={handleChange}
            />
          </label>

          {error && <p className="error">{error}</p>}
          {success && <p className="success">{success}</p>}

          <div className="admin-form-actions">
            <button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : editingId ? "Update Product" : "Create Product"}
            </button>
            {editingId && (
              <button type="button" className="button-link secondary" onClick={resetForm}>
                Cancel Edit
              </button>
            )}
          </div>
        </form>

        <div className="admin-list-card">
          <h2>Catalog Products</h2>

          {loadingProducts ? (
            <p className="status-text">Loading products...</p>
          ) : (
            <div className="admin-product-list">
              {products.map((product) => {
                const isLowStock = Number(product.countInStock) <= LOW_STOCK_LIMIT;

                return (
                <article key={product._id} className={isLowStock ? "admin-product-item low-stock" : "admin-product-item"}>
                  <div>
                    <h3>{product.title}</h3>
                    <p>
                      {product.category} | {formatCurrency(product.price)} | Stock: {product.countInStock}
                    </p>
                    {isLowStock && <p className="low-stock-text">Low stock: update inventory soon.</p>}
                  </div>
                  <div className="admin-item-actions">
                    <button type="button" className="button-link secondary" onClick={() => startEdit(product)}>
                      Edit
                    </button>
                    <button type="button" className="danger" onClick={() => handleDelete(product._id)}>
                      Delete
                    </button>
                  </div>
                </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default AdminPage;

