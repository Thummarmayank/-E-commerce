import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  isValidEmail,
  isValidFullName,
  isValidPhoneNumber,
  normalizeEmail,
  normalizePhoneNumber,
  normalizeText,
} from "../../utils/validation";

const initialFormData = {
  name: "",
  email: "",
  phoneNumber: "",
  password: "",
  confirmPassword: "",
};

function RegisterPage() {
  const [formData, setFormData] = useState(initialFormData);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const getSanitizedRegistrationData = () => {
    const normalizedName = normalizeText(formData.name);
    const normalizedEmail = normalizeEmail(formData.email);
    const normalizedPhoneNumber = normalizePhoneNumber(formData.phoneNumber);

    if (!isValidFullName(normalizedName)) {
      return { errorMessage: "Enter a valid full name." };
    }

    if (!isValidEmail(normalizedEmail)) {
      return { errorMessage: "Enter a valid email address." };
    }

    if (!isValidPhoneNumber(normalizedPhoneNumber)) {
      return { errorMessage: "Enter a valid phone number with country code if needed." };
    }

    if (formData.password.length < 6) {
      return { errorMessage: "Password must be at least 6 characters." };
    }

    if (formData.password !== formData.confirmPassword) {
      return { errorMessage: "Passwords do not match." };
    }

    return {
      payload: {
        name: normalizedName,
        email: normalizedEmail,
        phoneNumber: normalizedPhoneNumber,
        password: formData.password,
      },
    };
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const { payload, errorMessage } = getSanitizedRegistrationData();
    if (errorMessage) {
      setError(errorMessage);
      return;
    }

    setLoading(true);
    setError("");

    try {
      await register(payload);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="form-container auth-page">
      <h1 className="page-title">Create Account</h1>
      <p className="status-text">Sign up with your email and phone number to start shopping.</p>
      <form onSubmit={handleSubmit} className="form-card">
        <label>
          Name
          <input
            type="text"
            name="name"
            required
            minLength="2"
            value={formData.name}
            onChange={handleChange}
            disabled={loading}
          />
        </label>
        <label>
          Email
          <input
            type="email"
            name="email"
            required
            value={formData.email}
            onChange={handleChange}
            disabled={loading}
          />
        </label>
        <label>
          Phone Number
          <input
            type="tel"
            name="phoneNumber"
            required
            value={formData.phoneNumber}
            onChange={handleChange}
            placeholder="e.g. +919876543210"
            disabled={loading}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            name="password"
            required
            minLength={6}
            value={formData.password}
            onChange={handleChange}
            disabled={loading}
          />
        </label>
        <label>
          Confirm Password
          <input
            type="password"
            name="confirmPassword"
            required
            value={formData.confirmPassword}
            onChange={handleChange}
            disabled={loading}
          />
        </label>

        {error && <p className="error">{error}</p>}

        <button disabled={loading}>{loading ? "Creating Account..." : "Create Account"}</button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
      <p className="auth-switch">
        Want to deliver orders? <Link to="/delivery/register">Apply as a rider</Link>
      </p>
      <p className="auth-switch">
        Already a delivery partner? <Link to="/delivery/login">Delivery partner login</Link>
      </p>
    </section>
  );
}

export default RegisterPage;
