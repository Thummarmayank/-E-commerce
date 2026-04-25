import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { isValidEmail, normalizeEmail } from "../../utils/validation";

function LoginPage() {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (event) => {
    setFormData((prev) => ({ ...prev, [event.target.name]: event.target.value }));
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
      const user = await login({ ...formData, email: normalizedEmail });
      navigate(user.role === "admin" ? "/admin" : user.role === "delivery_partner" ? "/delivery" : "/");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="form-container auth-page">
      <h1 className="page-title">Welcome Back</h1>
      <p className="status-text">Sign in to check order history and complete checkout faster.</p>
      <form onSubmit={handleSubmit} className="form-card">
        <label>
          Email
          <input type="email" name="email" required value={formData.email} onChange={handleChange} />
        </label>
        <label>
          Password
          <input
            type="password"
            name="password"
            required
            value={formData.password}
            onChange={handleChange}
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button disabled={loading}>{loading ? "Signing in..." : "Login"}</button>
      </form>
      <p className="auth-switch">
        New customer? <Link to="/register">Create account</Link>
      </p>
      <p className="auth-switch">
        Riding with us? <Link to="/delivery/login">Open the delivery app</Link>
      </p>
    </section>
  );
}

export default LoginPage;
