import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./OrderTracking.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function OrderTracking() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchOrder() {
      try {
        const token = localStorage.getItem("twiggy_token");

        const response = await fetch(
          `${API_URL}/api/orders/track/${orderId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Unable to track order.");
        }

        setOrder(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchOrder();
    const interval=setInterval(fetchOrder,10000);
    return()=>clearInterval(interval);
  }, [orderId]);

  const statuses = [
    "PLACED",
    "ACCEPTED",
    "PREPARING",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
  ];

  if (loading) return <h2>Loading your order...</h2>;
  if (error) return <h2>{error}</h2>;
  if (!order) return <h2>Order not found.</h2>;

  const currentIndex = statuses.indexOf(order.status);

  return (
    <div className="tracking-page">
      <button onClick={() => navigate("/")}>← Home</button>

      <h1>Track Your Order 🚚</h1>

      <h3>Order ID: {order.order_id}</h3>

      <h2>Status: {order.status}</h2>
      {order.status === "DELIVERED" && (
  <h3>Your order has been delivered successfully! 🎉</h3>
)}

{order.status === "CANCELLED" && (
  <h3>This order has been cancelled.</h3>
)}

      {!["DELIVERED", "CANCELLED"].includes(order.status) && (
  <div className="tracking-steps">
    {statuses.map((status, index) => (
      <div
        key={status}
        className={`tracking-step ${
          index <= currentIndex ? "completed" : ""
        }`}
      >
        <span>
          {index <= currentIndex ? "✓" : "○"}
        </span>

        <p>{status.replaceAll("_", " ")}</p>
      </div>
    ))}
  </div>
)}
      <h2>Order Total: ₹{order.total_price}</h2>

      <p>Your Genie is keeping an eye on your order!</p>
    </div>
  );
}

export default OrderTracking;