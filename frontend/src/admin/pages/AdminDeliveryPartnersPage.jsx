import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

const APPROVAL_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

function AdminDeliveryPartnersPage() {
  const { user } = useAuth();
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const authHeaders = useMemo(
    () => ({
      headers: {
        Authorization: `Bearer ${user.token}`,
      },
    }),
    [user.token]
  );

  const fetchPartners = async () => {
    setLoading(true);
    setError("");

    try {
      const { data } = await api.get("/delivery-partners", authHeaders);
      setPartners(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load delivery partners");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners();
  }, []);

  const updateApproval = async (partnerId, approvalStatus) => {
    setSavingId(partnerId);
    setError("");
    setSuccess("");

    try {
      const { data } = await api.put(`/delivery-partners/${partnerId}/approval`, { approvalStatus }, authHeaders);
      setPartners((prev) => prev.map((partner) => (partner._id === partnerId ? data : partner)));
      setSuccess(`Delivery partner ${data.name} is now ${data.deliveryProfile?.approvalStatus || approvalStatus}.`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update delivery partner approval");
    } finally {
      setSavingId("");
    }
  };

  return (
    <section className="admin-page">
      <h1 className="page-title">Delivery Partner Applications</h1>
      <p className="status-text">Approve riders here before assigning them to customer orders.</p>

      {error && <p className="error">{error}</p>}
      {success && <p className="success">{success}</p>}

      {loading ? (
        <p className="status-text">Loading delivery partners...</p>
      ) : partners.length === 0 ? (
        <p className="status-text">No delivery partner applications yet.</p>
      ) : (
        <div className="admin-orders-list">
          {partners.map((partner) => (
            <article key={partner._id} className="admin-order-card">
              <div className="admin-order-main">
                <p className="order-id">Partner ID: {partner._id}</p>
                <p>
                  <strong>{partner.name}</strong> ({partner.email})
                </p>
                <p>Phone: {partner.phoneNumber || "-"}</p>
                <p>
                  Address: {partner.deliveryProfile?.addressLine || "-"}, {partner.deliveryProfile?.city || "-"} {partner.deliveryProfile?.postalCode || ""}
                </p>
                <p>Vehicle: {partner.deliveryProfile?.vehicleNumber || "-"}</p>
                <p className="status-text">
                  Applied: {partner.createdAt ? new Date(partner.createdAt).toLocaleString() : "-"}
                </p>
                <p className="status-text">
                  Last review: {partner.deliveryProfile?.reviewedAt ? new Date(partner.deliveryProfile.reviewedAt).toLocaleString() : "Not reviewed yet"}
                </p>
              </div>

              <div className="admin-order-side">
                <label>
                  Approval
                  <select
                    className="admin-status-select"
                    value={partner.deliveryProfile?.approvalStatus || "pending"}
                    onChange={(event) => updateApproval(partner._id, event.target.value)}
                    disabled={savingId === partner._id}
                  >
                    {APPROVAL_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="status-text">Approved partners will appear in the order assignment list.</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default AdminDeliveryPartnersPage;
