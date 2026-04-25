import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { isValidEmail, normalizeEmail } from "../../utils/validation";

function AdminLoginPage() {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { user, adminLogin, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.role === "admin") {
      navigate("/admin", { replace: true });
    }
  }, [user, navigate]);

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
      await adminLogin({ ...formData, email: normalizedEmail });
      navigate("/admin", { replace: true });
    } catch (err) {
      logout();
      setError(err.response?.data?.message || "Admin login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="admin-login-shell">
      <div className="admin-login-card">
        <p className="eyebrow">Secure Portal</p>
        <h1>Admin Login</h1>
        <p className="status-text">Only admin accounts can access product management tools.</p>

        <form onSubmit={handleSubmit} className="form-card">
          <label>
            Admin Email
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
          <button disabled={loading}>{loading ? "Signing in..." : "Login as Admin"}</button>
        </form>

        <p className="auth-switch">
          Need customer login? <Link to="/login">Go to customer sign-in</Link>
        </p>
        <p className="auth-switch">
          Delivery partner? <Link to="/delivery/login">Open the rider portal</Link>
        </p>
      </div>
    </section>
  );
}

export default AdminLoginPage;
