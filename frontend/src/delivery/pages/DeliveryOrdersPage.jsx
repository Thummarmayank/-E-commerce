import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { formatCurrency } from "../../utils/currency";

const formatDateTime = (value) => {
  if (!value) {
    return "-";
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }

  return parsed.toLocaleString();
};

const getAssignmentClassName = (status) => {
  if (status === "completed") {
    return "status-badge delivered";
  }

  if (status === "rejected") {
    return "status-badge cancelled";
  }

  if (status === "accepted") {
    return "status-badge shipped";
  }

  return "status-badge processing";
};

const buildDeliveryAddressText = (shippingAddress) => {
  if (!shippingAddress) {
    return "";
  }

  return [
    shippingAddress.address,
    shippingAddress.city,
    shippingAddress.postalCode,
    shippingAddress.country,
  ]
    .filter(Boolean)
    .join(", ");
};

const buildMapUrl = (shippingAddress) => {
  if (shippingAddress?.mapUrl) {
    return shippingAddress.mapUrl;
  }

  const addressText = buildDeliveryAddressText(shippingAddress);
  return addressText ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressText)}` : "";
};

function DeliveryOrdersPage() {
  const { refreshUser, user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actingOrderId, setActingOrderId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [checkingProfile, setCheckingProfile] = useState(true);

  const authHeaders = useMemo(
    () => ({
      headers: {
        Authorization: `Bearer ${user.token}`,
      },
    }),
    [user.token]
  );

  useEffect(() => {
    const syncProfile = async () => {
      try {
        await refreshUser();
      } catch (_error) {
        // The orders request below will surface token or access issues.
      } finally {
        setCheckingProfile(false);
      }
    };

    syncProfile();
  }, [refreshUser]);

  const approvalStatus = user?.deliveryProfile?.approvalStatus || "pending";

  useEffect(() => {
    if (checkingProfile) {
      return undefined;
    }

    if (approvalStatus !== "approved") {
      setOrders([]);
      setLoading(false);
      return undefined;
    }

    const fetchOrders = async () => {
      setLoading(true);
      setError("");

      try {
        const { data } = await api.get("/orders/delivery/mine", authHeaders);
        setOrders(data);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load assigned orders");
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
    return undefined;
  }, [approvalStatus, authHeaders, checkingProfile]);

  const updateOrderInState = (orderId, data) => {
    setOrders((prev) => prev.map((order) => (order._id === orderId ? { ...order, ...data } : order)));
  };

  const respondToAssignment = async (orderId, action) => {
    let reason = "";

    if (action === "reject") {
      const promptedReason = window.prompt("Add an optional note for admin before rejecting this order.", "");
      if (promptedReason === null) {
        return;
      }
      reason = promptedReason;
    }

    setActingOrderId(orderId);
    setError("");
    setSuccess("");

    try {
      const { data } = await api.put(`/orders/${orderId}/delivery-response`, { action, reason }, authHeaders);
      updateOrderInState(orderId, data);
      setSuccess(action === "accept" ? "Order accepted. You can now complete delivery from this hub." : "Assignment declined and sent back to admin.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not update delivery assignment");
    } finally {
      setActingOrderId("");
    }
  };

  const completeDelivery = async (orderId) => {
    setActingOrderId(orderId);
    setError("");
    setSuccess("");

    try {
      const { data } = await api.put(`/orders/${orderId}/delivery-complete`, {}, authHeaders);
      updateOrderInState(orderId, data);
      setSuccess("Order marked as delivered.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not mark this order as delivered");
    } finally {
      setActingOrderId("");
    }
  };

  if (checkingProfile) {
    return <p className="status-text">Checking rider profile...</p>;
  }

  if (approvalStatus !== "approved") {
    return (
      <section className="delivery-page">
        <div className="delivery-status-card">
          <h2 className="page-title">Application {approvalStatus === "rejected" ? "Needs Attention" : "Under Review"}</h2>
          <p className="status-text">
            {approvalStatus === "rejected"
              ? "Your rider profile is currently marked as rejected. Please contact admin before accepting deliveries."
              : "Your rider account has been created. Orders will appear here once admin approves your application."}
          </p>
          <div className="delivery-profile-grid">
            <div>
              <p className="order-id">Name: {user.name}</p>
              <p>Email: {user.email}</p>
              <p>Phone: {user.phoneNumber || "-"}</p>
            </div>
            <div>
              <p>Vehicle: {user.deliveryProfile?.vehicleNumber || "-"}</p>
              <p>City: {user.deliveryProfile?.city || "-"}</p>
              <p>Address: {user.deliveryProfile?.addressLine || "-"}</p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (loading) {
    return <p className="status-text">Loading assigned orders...</p>;
  }

  return (
    <section className="delivery-page">
      <div className="delivery-status-card compact">
        <h2 className="page-title">Assigned Orders</h2>
        <p className="status-text">Accept new dispatches, reject with a note when needed, and mark active drops as delivered.</p>
      </div>

      {error && <p className="error">{error}</p>}
      {success && <p className="success">{success}</p>}

      {!orders.length ? (
        <div className="delivery-status-card">
          <h2 className="page-title">No deliveries yet</h2>
          <p className="status-text">Admin-assigned orders will show up here automatically.</p>
        </div>
      ) : (
        <div className="delivery-orders-list">
          {orders.map((order) => {
            const assignmentStatus = order.deliveryAssignment?.status || "assigned";
            const itemCount = order.items.reduce((total, item) => total + item.qty, 0);
            const canRespond = assignmentStatus === "assigned";
            const canComplete = assignmentStatus === "accepted" && ["Accepted", "Paid", "Shipped"].includes(order.status);
            const deliveryAddress = buildDeliveryAddressText(order.shippingAddress);
            const mapUrl = buildMapUrl(order.shippingAddress);

            return (
              <article key={order._id} className="delivery-order-card">
                <div className="delivery-order-main">
                  <div className="delivery-order-header">
                    <div>
                      <p className="order-id">Order ID: {order._id}</p>
                      <p className="status-text">Assigned: {formatDateTime(order.deliveryAssignment?.assignedAt)}</p>
                    </div>
                    <span className={getAssignmentClassName(assignmentStatus)}>{assignmentStatus}</span>
                  </div>

                  <div className="delivery-profile-grid">
                    <div>
                      <p>
                        Customer: <strong>{order.customerSnapshot?.name || order.shippingAddress?.fullName || "Unknown"}</strong>
                      </p>
                      <p>Email: {order.customerSnapshot?.email || "-"}</p>
                      <p>Phone: {order.shippingAddress?.phoneNumber || "-"}</p>
                    </div>
                    <div>
                      <p>
                        Drop address: {deliveryAddress || "-"}
                      </p>
                      <p>Country: {order.shippingAddress?.country || "-"}</p>
                      {order.shippingAddress?.mapUrl && <p className="status-text">Exact map location added by customer.</p>}
                      <p>Payment: {order.paymentMethod}</p>
                    </div>
                  </div>

                  <div className="delivery-meta-row">
                    <p>Status: {order.status}</p>
                    <p>Items: {itemCount}</p>
                    <p>Total: {formatCurrency(order.totalPrice)}</p>
                    <p>ETA: {formatDateTime(order.estimatedDeliveryDate)}</p>
                  </div>

                  <div className="delivery-item-list">
                    {order.items.map((item) => (
                      <p key={`${order._id}-${item.product || item.title}`}>
                        {item.title} x {item.qty}
                      </p>
                    ))}
                  </div>

                  {order.deliveryAssignment?.rejectionReason && (
                    <p className="status-text">Your note: {order.deliveryAssignment.rejectionReason}</p>
                  )}
                  {order.deliveryAssignment?.acceptedAt && <p className="status-text">Accepted at: {formatDateTime(order.deliveryAssignment.acceptedAt)}</p>}
                  {order.deliveryAssignment?.completedAt && <p className="status-text">Completed at: {formatDateTime(order.deliveryAssignment.completedAt)}</p>}
                </div>

                <div className="delivery-order-actions">
                  {mapUrl && (
                    <a className="button-link map-action" href={mapUrl} target="_blank" rel="noreferrer">
                      Open Map
                    </a>
                  )}
                  <button type="button" onClick={() => respondToAssignment(order._id, "accept")} disabled={!canRespond || actingOrderId === order._id}>
                    Accept Order
                  </button>
                  <button
                    type="button"
                    className="button-link secondary"
                    onClick={() => respondToAssignment(order._id, "reject")}
                    disabled={!canRespond || actingOrderId === order._id}
                  >
                    Reject Order
                  </button>
                  <button type="button" className="success-action" onClick={() => completeDelivery(order._id)} disabled={!canComplete || actingOrderId === order._id}>
                    Mark Delivered
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default DeliveryOrdersPage;
