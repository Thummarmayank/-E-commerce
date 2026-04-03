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
  otp: "",
};

function RegisterPage() {
  const [formData, setFormData] = useState(initialFormData);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpRequested, setOtpRequested] = useState(false);
  const { requestRegistrationOtp, register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const unlockDetails = () => {
    setOtpRequested(false);
    setFormData((prev) => ({ ...prev, otp: "" }));
    setError("");
    setSuccess("Update your details and request a fresh verification code.");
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

  const handleRequestOtp = async () => {
    const { payload, errorMessage } = getSanitizedRegistrationData();
    if (errorMessage) {
      setError(errorMessage);
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await requestRegistrationOtp(payload);
      setOtpRequested(true);
      setSuccess(response.message || `Verification code sent to ${payload.email}.`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not send the verification code right now.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!otpRequested) {
      await handleRequestOtp();
      return;
    }

    const { payload, errorMessage } = getSanitizedRegistrationData();
    if (errorMessage) {
      setError(errorMessage);
      return;
    }

    if (!/^\d{6}$/.test(String(formData.otp).trim())) {
      setError("Enter the 6-digit verification code sent to your email.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await register({
        ...payload,
        otp: String(formData.otp).trim(),
      });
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
      <p className="status-text">Sign up with your email and phone number. We will send a 6-digit email verification code.</p>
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
            disabled={otpRequested || loading}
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
            disabled={otpRequested || loading}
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
            disabled={otpRequested || loading}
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
            disabled={otpRequested || loading}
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
            disabled={otpRequested || loading}
          />
        </label>

        {otpRequested && (
          <label>
            Email Verification Code
            <input
              type="text"
              name="otp"
              required
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength="6"
              value={formData.otp}
              onChange={handleChange}
              placeholder="Enter 6-digit code"
              disabled={loading}
            />
          </label>
        )}

        {error && <p className="error">{error}</p>}
        {success && <p className="success">{success}</p>}

        <button disabled={loading}>
          {loading
            ? otpRequested
              ? "Checking Code..."
              : "Sending Code..."
            : otpRequested
              ? "Verify Code & Create Account"
              : "Send Verification Code"}
        </button>

        {otpRequested && (
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button type="button" className="button-link secondary" onClick={handleRequestOtp} disabled={loading}>
              Resend Code
            </button>
            <button type="button" className="button-link secondary" onClick={unlockDetails} disabled={loading}>
              Change Details
            </button>
          </div>
        )}
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </section>
  );
}

export default RegisterPage;
