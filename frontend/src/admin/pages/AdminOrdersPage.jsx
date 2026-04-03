import { useEffect, useState } from "react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

const STATUS_FLOW = {
  Pending: ["Pending", "Accepted", "Cancelled"],
  Accepted: ["Accepted", "Shipped", "Cancelled"],
  Paid: ["Paid", "Shipped", "Cancelled"],
  Shipped: ["Shipped", "Delivered"],
  Delivered: ["Delivered", "Returned"],
  Cancelled: ["Cancelled"],
  Returned: ["Returned"],
};

const FINAL_STATUSES = new Set(["Cancelled", "Returned"]);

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

function AdminOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingOrderId, setSavingOrderId] = useState("");
  const [updatingEstimateOrderId, setUpdatingEstimateOrderId] = useState("");
  const [deliveryDrafts, setDeliveryDrafts] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const authHeaders = {
    headers: {
      Authorization: `Bearer ${user.token}`,
    },
  };

  const fetchOrders = async () => {
    setLoading(true);
    setError("");

    try {
      const { data } = await api.get("/orders/admin", authHeaders);
      setOrders(data);
      const nextDrafts = data.reduce((acc, order) => {
        const days = Number(order.estimatedDeliveryDays);
        acc[order._id] = Number.isFinite(days) && days > 0 ? String(days) : "5";
        return acc;
      }, {});
      setDeliveryDrafts(nextDrafts);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const updateStatus = async (orderId, currentStatus, nextStatus) => {
    if (currentStatus === nextStatus) {
      return;
    }

    setSavingOrderId(orderId);
    setError("");
    setSuccess("");

    try {
      const { data } = await api.put(`/orders/${orderId}/status`, { status: nextStatus }, authHeaders);
      setOrders((prev) => prev.map((order) => (order._id === orderId ? { ...order, ...data } : order)));
      setSuccess(`Order ${orderId.slice(-6)} updated to ${nextStatus}.`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update order status");
    } finally {
      setSavingOrderId("");
    }
  };

  const updateDeliveryEstimate = async (order) => {
    const rawValue = deliveryDrafts[order._id];
    const days = Math.floor(Number(rawValue));

    if (!Number.isInteger(days) || days < 1 || days > 15) {
      setError("Delivery duration must be between 1 and 15 days.");
      return;
    }

    if (days === Number(order.estimatedDeliveryDays)) {
      return;
    }

    setUpdatingEstimateOrderId(order._id);
    setError("");
    setSuccess("");

    try {
      const { data } = await api.put(`/orders/${order._id}/delivery-estimate`, { estimatedDeliveryDays: days }, authHeaders);
      setOrders((prev) => prev.map((item) => (item._id === order._id ? { ...item, ...data } : item)));
      setDeliveryDrafts((prev) => ({ ...prev, [order._id]: String(data.estimatedDeliveryDays || days) }));
      setSuccess(`Delivery duration updated for order ${order._id.slice(-6)}.`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update delivery estimate");
    } finally {
      setUpdatingEstimateOrderId("");
    }
  };

  return (
    <section className="admin-page">
      <h2 className="page-title">Order Management</h2>
      <p className="status-text">
        Admin can change delivery duration. Customers can request cancel before delivery and return after delivery.
      </p>

      {error && <p className="error">{error}</p>}
      {success && <p className="success">{success}</p>}

      {loading ? (
        <p className="status-text">Loading orders...</p>
      ) : (
        <div className="admin-orders-list">
          {orders.map((order) => {
            const isFinal = FINAL_STATUSES.has(order.status);
            const options = STATUS_FLOW[order.status] || [order.status];
            const requestType = order.customerRequest?.type || "none";
            const customerName = order.user?.name || order.customerSnapshot?.name || "Unknown";
            const customerEmail = order.user?.email || order.customerSnapshot?.email || "no email";

            return (
              <article key={order._id} className="admin-order-card">
                <div className="admin-order-main">
                  <p className="order-id">Order ID: {order._id}</p>
                  <p>
                    Customer: <strong>{customerName}</strong> ({customerEmail})
                  </p>
                  <p>{new Date(order.createdAt).toLocaleString()}</p>
                  <p>
                    Total: <strong>${order.totalPrice.toFixed(2)}</strong>
                  </p>
                  <p className="status-text">
                    ETA: {order.estimatedDeliveryDays || "-"} days ({formatDateTime(order.estimatedDeliveryDate)})
                  </p>
                  {order.deliveredAt && <p className="status-text">Delivered on: {formatDateTime(order.deliveredAt)}</p>}
                  {requestType !== "none" && (
                    <p className="status-text">
                      Customer request: <strong>{requestType === "cancel" ? "Cancel Order" : "Return Order"}</strong>
                      {order.customerRequest?.createdAt ? ` (${formatDateTime(order.customerRequest.createdAt)})` : ""}
                    </p>
                  )}
                  {order.customerRequest?.message && <p className="status-text">Message: {order.customerRequest.message}</p>}
                </div>

                <div className="admin-order-side">
                  <label>
                    Status
                    <select
                      className="admin-status-select"
                      value={order.status}
                      onChange={(event) => updateStatus(order._id, order.status, event.target.value)}
                      disabled={savingOrderId === order._id || isFinal}
                    >
                      {options.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Delivery days
                    <div className="admin-delivery-edit">
                      <input
                        type="number"
                        min="1"
                        max="15"
                        value={deliveryDrafts[order._id] ?? ""}
                        onChange={(event) =>
                          setDeliveryDrafts((prev) => ({
                            ...prev,
                            [order._id]: event.target.value,
                          }))
                        }
                        disabled={updatingEstimateOrderId === order._id || isFinal}
                      />
                      <button
                        type="button"
                        onClick={() => updateDeliveryEstimate(order)}
                        disabled={updatingEstimateOrderId === order._id || isFinal}
                      >
                        Save
                      </button>
                    </div>
                  </label>

                  {isFinal && <p className="status-text">Final status locked.</p>}
                  <p className="status-text">Items: {order.items.reduce((acc, item) => acc + item.qty, 0)}</p>
                </div>
              </article>
            );
          })}

          {orders.length === 0 && <p className="status-text">No orders found.</p>}
        </div>
      )}
    </section>
  );
}

export default AdminOrdersPage;