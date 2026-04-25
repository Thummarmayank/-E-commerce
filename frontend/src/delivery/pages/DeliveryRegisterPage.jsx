import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  isValidAddress,
  isValidEmail,
  isValidFullName,
  isValidPhoneNumber,
  isValidPlace,
  isValidPostalCode,
  isValidVehicleNumber,
  normalizeEmail,
  normalizePhoneNumber,
  normalizeText,
  normalizeVehicleNumber,
} from "../../utils/validation";

const initialFormData = {
  name: "",
  email: "",
  phoneNumber: "",
  password: "",
  confirmPassword: "",
  addressLine: "",
  city: "",
  postalCode: "",
  vehicleNumber: "",
};

function DeliveryRegisterPage() {
  const [formData, setFormData] = useState(initialFormData);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const { deliveryRegister } = useAuth();
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const getSanitizedPayload = () => {
    const payload = {
      name: normalizeText(formData.name),
      email: normalizeEmail(formData.email),
      phoneNumber: normalizePhoneNumber(formData.phoneNumber),
      password: formData.password,
      addressLine: normalizeText(formData.addressLine),
      city: normalizeText(formData.city),
      postalCode: normalizeText(formData.postalCode),
      vehicleNumber: normalizeVehicleNumber(formData.vehicleNumber),
    };

    if (!isValidFullName(payload.name)) {
      return { errorMessage: "Enter a valid full name." };
    }

    if (!isValidEmail(payload.email)) {
      return { errorMessage: "Enter a valid email address." };
    }

    if (!isValidPhoneNumber(payload.phoneNumber)) {
      return { errorMessage: "Enter a valid phone number with country code if needed." };
    }

    if (!isValidAddress(payload.addressLine)) {
      return { errorMessage: "Enter a valid address." };
    }

    if (!isValidPlace(payload.city)) {
      return { errorMessage: "Enter a valid city." };
    }

    if (!isValidPostalCode(payload.postalCode)) {
      return { errorMessage: "Enter a valid PIN or postal code." };
    }

    if (!isValidVehicleNumber(payload.vehicleNumber)) {
      return { errorMessage: "Enter a valid vehicle number." };
    }

    if (payload.password.length < 6) {
      return { errorMessage: "Password must be at least 6 characters." };
    }

    if (formData.password !== formData.confirmPassword) {
      return { errorMessage: "Passwords do not match." };
    }

    return { payload };
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const { payload, errorMessage } = getSanitizedPayload();
    if (errorMessage) {
      setError(errorMessage);
      return;
    }

    setLoading(true);

    try {
      await deliveryRegister(payload);
      setSuccess("Application submitted. You can start using the hub after admin approval.");
      navigate("/delivery", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit your delivery partner application.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="delivery-auth-shell">
      <div className="delivery-auth-card">
        <p className="eyebrow">Join The Fleet</p>
        <h1>Become a Delivery Partner</h1>
        <p className="status-text">Share your rider details once. Admin will review your application before dispatch access is enabled.</p>

        <form onSubmit={handleSubmit} className="form-card">
          <label>
            Full Name
            <input type="text" name="name" required value={formData.name} onChange={handleChange} disabled={loading} />
          </label>
          <label>
            Email
            <input type="email" name="email" required value={formData.email} onChange={handleChange} disabled={loading} />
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
            Address
            <input
              type="text"
              name="addressLine"
              required
              value={formData.addressLine}
              onChange={handleChange}
              placeholder="Pickup hub or current address"
              disabled={loading}
            />
          </label>
          <div className="delivery-form-grid">
            <label>
              City
              <input type="text" name="city" required value={formData.city} onChange={handleChange} disabled={loading} />
            </label>
            <label>
              PIN / Postal Code
              <input type="text" name="postalCode" required value={formData.postalCode} onChange={handleChange} disabled={loading} />
            </label>
          </div>
          <label>
            Vehicle Number
            <input
              type="text"
              name="vehicleNumber"
              required
              value={formData.vehicleNumber}
              onChange={handleChange}
              placeholder="e.g. GJ01AB1234"
              disabled={loading}
            />
          </label>
          <div className="delivery-form-grid">
            <label>
              Password
              <input type="password" name="password" required minLength={6} value={formData.password} onChange={handleChange} disabled={loading} />
            </label>
            <label>
              Confirm Password
              <input type="password" name="confirmPassword" required value={formData.confirmPassword} onChange={handleChange} disabled={loading} />
            </label>
          </div>
          {error && <p className="error">{error}</p>}
          {success && <p className="success">{success}</p>}
          <button disabled={loading}>{loading ? "Submitting..." : "Submit Rider Application"}</button>
        </form>

        <p className="auth-switch">
          Already registered? <Link to="/delivery/login">Sign in</Link>
        </p>
      </div>
    </section>
  );
}

export default DeliveryRegisterPage;
