import { Link, useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../../services/api";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { formatCurrency } from "../../utils/currency";
import { handleProductImageError } from "../../utils/images";

function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, items } = useCart();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      setError("");

      try {
        const { data } = await api.get(`/products/${id}`);
        setProduct(data);
      } catch (err) {
        setError(err.response?.data?.message || "Product not found");
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  const inCartQty = product ? items.find((item) => item.product === product._id)?.qty || 0 : 0;
  const totalStock = product ? Math.max(Number(product.countInStock) || 0, 0) : 0;
  const availableToAdd = Math.max(totalStock - inCartQty, 0);
  const stockMax = Math.max(availableToAdd, 1);

  useEffect(() => {
    if (availableToAdd > 0 && qty > availableToAdd) {
      setQty(availableToAdd);
    }

    if (availableToAdd === 0 && qty !== 1) {
      setQty(1);
    }
  }, [availableToAdd, qty]);

  if (loading) {
    return <p className="status-text">Loading product...</p>;
  }

  if (error || !product) {
    return (
      <section>
        <p className="error">{error || "Product not found"}</p>
        <Link to="/" className="button-link">
          Back to products
        </Link>
      </section>
    );
  }

  const updateQty = (value) => {
    const parsed = Number(value) || 1;
    const bounded = Math.min(Math.max(parsed, 1), stockMax);
    setQty(bounded);
  };

  const handleAddToCart = () => {
    if (isAdmin || availableToAdd < 1) {
      return;
    }

    addToCart(product, qty);
    navigate("/cart");
  };

  return (
    <section className="details-layout">
      <img src={product.image} alt={product.title} className="details-image" onError={handleProductImageError} />

      <div className="details-info">
        <p className="product-category">{product.category}</p>
        <h1>{product.title}</h1>
        <p>{product.description}</p>
        <p className="price">{formatCurrency(product.price)}</p>
        <p className={totalStock > 0 ? "success" : "error"}>
          {totalStock > 0 ? `Total stock: ${totalStock}` : "Out of stock"}
        </p>
        {totalStock > 0 && <p className="status-text">Remaining to add: {availableToAdd}</p>}
        {inCartQty > 0 && !isAdmin && <p className="status-text">Already in cart: {inCartQty}</p>}
        {isAdmin && <p className="status-text">Admin view only: ordering is disabled.</p>}

        <div className="details-actions">
          <label>
            Quantity
            <div className="qty-stepper">
              <button type="button" onClick={() => updateQty(qty - 1)} disabled={isAdmin || qty <= 1}>
                -
              </button>
              <input
                type="number"
                min="1"
                max={stockMax}
                value={qty}
                onChange={(event) => updateQty(event.target.value)}
                disabled={isAdmin}
              />
              <button
                type="button"
                onClick={() => updateQty(qty + 1)}
                disabled={isAdmin || availableToAdd < 1 || qty >= stockMax}
              >
                +
              </button>
            </div>
          </label>
          <button onClick={handleAddToCart} disabled={isAdmin || availableToAdd < 1}>
            {isAdmin ? "View only" : "Add to cart"}
          </button>
          <Link to="/" className="button-link secondary details-back-link">
            Continue shopping
          </Link>
        </div>
      </div>
    </section>
  );
}

export default ProductDetailsPage;
