import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import { formatCurrency } from "../../utils/currency";

const formatDate = (value) => {
  if (!value) {
    return "-";
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }

  return parsed.toLocaleDateString();
};

const getStatusBadgeClass = (status) => {
  const normalized = String(status || "").toLowerCase();

  if (normalized.includes("delivered") || normalized.includes("returned")) {
    return "status-badge delivered";
  }

  if (normalized.includes("cancel")) {
    return "status-badge cancelled";
  }

  if (normalized.includes("shipped")) {
    return "status-badge shipped";
  }

  return "status-badge processing";
};

const getOrderTimelineSteps = (status) => {
  if (status === "Cancelled") {
    return [
      { label: "Pending", state: "completed" },
      { label: "Cancelled", state: "stopped" },
    ];
  }

  if (status === "Returned") {
    return [
      { label: "Pending", state: "completed" },
      { label: "Accepted", state: "completed" },
      { label: "Shipped", state: "completed" },
      { label: "Delivered", state: "completed" },
      { label: "Returned", state: "stopped" },
    ];
  }

  const normalizedStatus = status === "Paid" ? "Accepted" : status;
  const labels = ["Pending", "Accepted", "Shipped", "Delivered"];
  const currentIndex = Math.max(labels.indexOf(normalizedStatus), 0);

  return labels.map((label, index) => ({
    label,
    state: index < currentIndex ? "completed" : index === currentIndex ? "active" : "upcoming",
  }));
};

function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestingOrderId, setRequestingOrderId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      setError("");

      try {
        const { data } = await api.get("/orders/mine", {
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        });
        setOrders(data);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load orders");
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [user.token]);

  const sendRequest = async (orderId, type) => {
    setRequestingOrderId(orderId);
    setError("");
    setSuccess("");

    try {
      const { data } = await api.put(
        `/orders/${orderId}/request`,
        { type },
        {
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        }
      );

      setOrders((prev) => prev.map((order) => (order._id === orderId ? { ...order, ...data } : order)));
      setSuccess(`Your ${type} request was sent to admin.`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send request");
    } finally {
      setRequestingOrderId("");
    }
  };

  if (loading) {
    return <p className="status-text">Loading orders...</p>;
  }

  if (error && !orders.length) {
    return <p className="error">{error}</p>;
  }

  if (!orders.length) {
    return (
      <section>
        <h1 className="page-title">My Orders</h1>
        <p>No orders yet.</p>
        <Link className="button-link" to="/">
          Start shopping
        </Link>
      </section>
    );
  }

  return (
    <section>
      <h1 className="page-title">My Orders</h1>
      {error && <p className="error">{error}</p>}
      {success && <p className="success">{success}</p>}
      <div className="orders-list">
        {orders.map((order) => {
          const status = order.status || "Pending";
          const requestType = order.customerRequest?.type || "none";
          const canCancel = ["Pending", "Accepted", "Paid", "Shipped"].includes(status) && requestType !== "cancel";
          const canReturn = status === "Delivered" && requestType !== "return";
          const estimatedDays = Number(order.estimatedDeliveryDays);
          const deliveryPartner = order.deliveryPartner;

          return (
            <article key={order._id} className="order-card">
              <div>
                <p className="order-id">Order ID: {order._id}</p>
                <p>{new Date(order.createdAt).toLocaleString()}</p>
                <p className="status-text">
                  ETA: {Number.isFinite(estimatedDays) && estimatedDays > 0 ? `${estimatedDays} days` : "-"} ({formatDate(order.estimatedDeliveryDate)})
                </p>
                <ol className="order-timeline" aria-label={`Order ${order._id} progress`}>
                  {getOrderTimelineSteps(status).map((step) => (
                    <li key={step.label} className={`timeline-step ${step.state}`}>
                      <span className="timeline-dot" aria-hidden="true" />
                      <span>{step.label}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <p>
                  Status: <span className={getStatusBadgeClass(status)}>{status}</span>
                </p>
                <p>Items: {order.items.reduce((acc, item) => acc + item.qty, 0)}</p>
                {status === "Delivered" && order.deliveredAt && <p className="status-text">Delivered on: {formatDate(order.deliveredAt)}</p>}
                {requestType !== "none" && (
                  <p className="status-text">
                    Request sent: {requestType === "cancel" ? "Cancel Order" : "Return Order"}
                  </p>
                )}
                {deliveryPartner && (
                  <div className="customer-delivery-card">
                    <p>
                      Delivery partner: <strong>{deliveryPartner.name}</strong>
                    </p>
                    {deliveryPartner.phoneHint && <p className="status-text">{deliveryPartner.phoneHint}</p>}
                  </div>
                )}
              </div>
              <div>
                <p>
                  Total: <strong>{formatCurrency(order.totalPrice)}</strong>
                </p>
                <p>Payment: {order.paymentMethod}</p>
                <div className="order-request-actions">
                  <button
                    type="button"
                    disabled={!canCancel || requestingOrderId === order._id}
                    onClick={() => sendRequest(order._id, "cancel")}
                  >
                    Request Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!canReturn || requestingOrderId === order._id}
                    onClick={() => sendRequest(order._id, "return")}
                  >
                    Request Return
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default OrdersPage;
