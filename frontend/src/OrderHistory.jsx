
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function OrderHistory() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchOrderHistory() {
      try {
        const token = localStorage.getItem("twiggy_token");

        const response = await fetch(
          `${API_URL}/api/orders/history`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Unable to load order history.");
        }

        setOrders(data.orders || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchOrderHistory();
  }, []);

  return (
    <div className="order-history-page">
      <button onClick={() => navigate("/")}>← Home</button>

      <h1>My Order History 📦</h1>
      <p>All your previous orders in one place.</p>

      {loading && <h3>Loading your orders...</h3>}

      {error && <p>{error}</p>}

      {!loading && !error && orders.length === 0 && (
        <h3>You haven't placed any orders yet!</h3>
      )}

      {!loading && orders.map((order) => (
        <div className="history-card" key={order.order_id}>
          <h3>Order ID: {order.order_id}</h3>

          <p>Status: {order.status}</p>

          <p>Total: ₹{order.total_price}</p>

          <p>
            Date: {order.created_at
              ? new Date(order.created_at).toLocaleString()
              : "Not available"}
          </p>

         {!["DELIVERED", "CANCELLED"].includes(order.status) && (
  <button
    onClick={() =>
      navigate(`/track-order/${order.order_id}`)
    }
  >
    Track Order 🚚
  </button>
)}
        </div>
      ))}
    </div>
  );
}

export default OrderHistory;
