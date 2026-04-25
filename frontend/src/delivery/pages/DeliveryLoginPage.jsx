import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { isValidEmail, normalizeEmail } from "../../utils/validation";

function DeliveryLoginPage() {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { deliveryLogin, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.role === "delivery_partner") {
      navigate("/delivery", { replace: true });
    }
  }, [navigate, user]);

  const handleChange = (event) => {
    setFormData((prev) => ({ ...prev, [event.target.name]: event.target.value }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const normalizedEmail = normalizeEmail(formData.email);
    if (!isValidEmail(normalizedEmail)) {
      setError("Enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      await deliveryLogin({ ...formData, email: normalizedEmail });
      navigate("/delivery", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Delivery login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="delivery-auth-shell">
      <div className="delivery-auth-card">
        <p className="eyebrow">Dispatch Ready</p>
        <h1>Delivery Partner Login</h1>
        <p className="status-text">Sign in to review assigned orders and update deliveries in real time.</p>

        <form onSubmit={handleSubmit} className="form-card">
          <label>
            Email
            <input type="email" name="email" required value={formData.email} onChange={handleChange} />
          </label>
          <label>
            Password
            <input type="password" name="password" required value={formData.password} onChange={handleChange} />
          </label>
          {error && <p className="error">{error}</p>}
          <button disabled={loading}>{loading ? "Signing in..." : "Login to Delivery Hub"}</button>
        </form>

        <p className="auth-switch">
          New rider? <Link to="/delivery/register">Apply here</Link>
        </p>
        <p className="auth-switch">
          Customer login? <Link to="/login">Go to customer sign-in</Link>
        </p>
        <p className="auth-switch">
          Admin team? <Link to="/admin/login">Go to admin login</Link>
        </p>
      </div>
    </section>
  );
}

export default DeliveryLoginPage;
