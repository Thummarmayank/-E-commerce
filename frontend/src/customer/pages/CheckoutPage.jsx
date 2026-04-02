import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import api from "../../services/api";

function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const shipping = subtotal >= 100 ? 0 : 8;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  const [formData, setFormData] = useState({
    fullName: user?.name || "",
    address: "",
    city: "",
    postalCode: "",
    country: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    setFormData((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!user?.token) {
      setError("Session expired. Please login again.");
      return;
    }

    if (user?.role === "admin") {
      setError("Admin can view items only and cannot place orders.");
      return;
    }

    if (items.length === 0) {
      setError("Your cart is empty");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const { data } = await api.post(
        "/orders",
        {
          items,
          shippingAddress: formData,
          paymentMethod: "Cash on Delivery",
          totalPrice: total,
        },
        {
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        }
      );

      clearCart();

      const days = Number(data?.estimatedDeliveryDays);
      const etaText = Number.isFinite(days) && days > 0 ? ` Estimated delivery in about ${days} day${days > 1 ? "s" : ""}.` : "";
      setSuccess(`Order placed successfully.${etaText}`);

      setTimeout(() => {
        navigate("/orders");
      }, 1500);
    } catch (err) {
      if (!err.response) {
        setError("Cannot reach backend. Start backend server and check allowed frontend origin.");
      } else {
        setError(err.response.data?.message || `Failed to place order (${err.response.status})`);
      }
    } finally {
      setLoading(false);
    }
  };

  if (user?.role === "admin") {
    return (
      <section>
        <h1 className="page-title">Checkout</h1>
        <p className="error">Admin can view items only and cannot place orders.</p>
        <Link to="/" className="button-link">
          Back to products
        </Link>
      </section>
    );
  }

  return (
    <section className="checkout-layout">
      <div className="form-container">
        <h1 className="page-title">Checkout</h1>
        <p className="status-text">Add your shipping details to complete your order.</p>
        <form onSubmit={handleSubmit} className="form-card">
          <div className="shipping-form-grid">
            <label>
              Full Name
              <input type="text" name="fullName" required value={formData.fullName} onChange={handleChange} />
            </label>
            <label>
              Address
              <input type="text" name="address" required value={formData.address} onChange={handleChange} />
            </label>
            <label>
              City
              <input type="text" name="city" required value={formData.city} onChange={handleChange} />
            </label>
            <label>
              Postal Code
              <input
                type="text"
                name="postalCode"
                required
                value={formData.postalCode}
                onChange={handleChange}
              />
            </label>
            <label>
              Country
              <input type="text" name="country" required value={formData.country} onChange={handleChange} />
            </label>
          </div>

          {error && <p className="error">{error}</p>}
          {success && <p className="success">{success}</p>}

          <button disabled={loading}>{loading ? "Placing order..." : "Place order"}</button>
        </form>
      </div>

      <aside className="summary-card">
        <h3>Payment Summary</h3>
        <p>
          <span>Items</span>
          <strong>{items.reduce((acc, item) => acc + item.qty, 0)}</strong>
        </p>
        <p>
          <span>Subtotal</span>
          <strong>${subtotal.toFixed(2)}</strong>
        </p>
        <p>
          <span>Shipping</span>
          <strong>{shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}</strong>
        </p>
        <p>
          <span>Tax</span>
          <strong>${tax.toFixed(2)}</strong>
        </p>
        <p className="summary-total">
          <span>Total</span>
          <strong>${total.toFixed(2)}</strong>
        </p>
        <p className="payment-method-pill">Payment method: Cash on Delivery</p>
        <p className="status-text">Estimated delivery: around 5 days (admin can update this later).</p>
      </aside>
    </section>
  );
}

export default CheckoutPage;
