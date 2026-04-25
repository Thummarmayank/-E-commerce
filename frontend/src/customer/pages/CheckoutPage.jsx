import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import api from "../../services/api";
import {
  isValidFullName,
  isValidPhoneNumber,
  isValidPlace,
  isValidPostalCode,
  normalizePhoneNumber,
  normalizeText,
} from "../../utils/validation";
import { formatCurrency } from "../../utils/currency";
import { calculateOrderSummary, TAX_RATE } from "../../utils/pricing";

function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const { shipping, tax, total } = calculateOrderSummary(subtotal);

  const [formData, setFormData] = useState({
    fullName: user?.name || "",
    address: "",
    city: "",
    postalCode: "",
    country: "",
    phoneNumber: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    setFormData((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const buildValidatedShippingAddress = () => {
    const normalized = {
      fullName: normalizeText(formData.fullName),
      address: normalizeText(formData.address),
      city: normalizeText(formData.city),
      postalCode: normalizeText(formData.postalCode),
      country: normalizeText(formData.country),
      phoneNumber: normalizePhoneNumber(formData.phoneNumber),
    };

    if (!isValidFullName(normalized.fullName)) {
      return { ok: false, message: "Enter a valid full name." };
    }

    if (normalized.address.length < 5) {
      return { ok: false, message: "Enter a valid address." };
    }

    if (!isValidPlace(normalized.city)) {
      return { ok: false, message: "Enter a valid city name." };
    }

    if (!isValidPostalCode(normalized.postalCode)) {
      return { ok: false, message: "Enter a valid PIN / postal code." };
    }

    if (!isValidPlace(normalized.country)) {
      return { ok: false, message: "Enter a valid country name." };
    }

    if (!isValidPhoneNumber(normalized.phoneNumber)) {
      return { ok: false, message: "Enter a valid phone number." };
    }

    return { ok: true, value: normalized };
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

    const shippingValidation = buildValidatedShippingAddress();
    if (!shippingValidation.ok) {
      setError(shippingValidation.message);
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
          shippingAddress: shippingValidation.value,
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
              <input type="text" name="fullName" required value={formData.fullName} onChange={handleChange} minLength="2" />
            </label>
            <label>
              Address
              <input type="text" name="address" required value={formData.address} onChange={handleChange} minLength="5" />
            </label>
            <label>
              City
              <input type="text" name="city" required value={formData.city} onChange={handleChange} />
            </label>
            <label>
              PIN / Postal Code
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
            <label>
              Phone Number
              <input
                type="tel"
                name="phoneNumber"
                required
                value={formData.phoneNumber}
                onChange={handleChange}
                placeholder="Enter phone number"
              />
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
          <strong>{formatCurrency(subtotal)}</strong>
        </p>
        <p>
          <span>Shipping</span>
          <strong>{shipping === 0 ? "Free" : formatCurrency(shipping)}</strong>
        </p>
        <p>
          <span>Tax ({Math.round(TAX_RATE * 100)}%)</span>
          <strong>{formatCurrency(tax)}</strong>
        </p>
        <p className="summary-total">
          <span>Total</span>
          <strong>{formatCurrency(total)}</strong>
        </p>
        <p className="payment-method-pill">Payment method: Cash on Delivery</p>
        <p className="status-text">Estimated delivery: around 5 days (admin can update this later).</p>
      </aside>
    </section>
  );
}

export default CheckoutPage;
