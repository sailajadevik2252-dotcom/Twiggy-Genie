import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./MenuPage.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function MenuPage({ restaurant, menu, onBack }) {
  const navigate = useNavigate();

  const [cart, setCart] = useState({});
  const [message, setMessage] = useState("");
  const [loadingDish, setLoadingDish] = useState(null);

  async function addToCart(dish) {
    setLoadingDish(dish.id);
    setMessage("");

    try {
      const token = localStorage.getItem("twiggy_token");

      if (!token) {
        setMessage("Please create your food profile first.");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/cart/add?dish_id=${dish.id}&quantity=1`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to add dish.");
      }

      setCart((previous) => ({
        ...previous,
        [dish.id]: (previous[dish.id] || 0) + 1
      }));

      setMessage(`${dish.name} added to your cart! 🛒`);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoadingDish(null);
    }
  }

  const cartCount = Object.values(cart).reduce(
    (total, quantity) => total + quantity,
    0
  );

  const cartTotal = menu.reduce(
    (total, dish) => total + dish.price * (cart[dish.id] || 0),
    0
  );

  return (
    <div className="menu-page">
      <button className="back-button" onClick={onBack}>
        ← Back to Restaurants
      </button>

      <div className="menu-header">
        <h1>{restaurant?.name}</h1>
        <p>{restaurant?.cuisine}</p>
        <p>⭐ {restaurant?.rating} · {restaurant?.city}</p>
      </div>

      <h2>Explore Our Menu 🍽️</h2>

      {message && <p className="cart-message">{message}</p>}

      <div className="menu-grid">
        {menu.map((dish) => (
          <div className="menu-card" key={dish.id}>
            <h3>{dish.name}</h3>
            <p>₹{dish.price}</p>
            <p>⭐ {dish.rating}</p>

            <p>
              {dish.veg_type === "veg"
                ? "🥗 Vegetarian"
                : dish.veg_type === "egg"
                ? "🥚 Egg"
                : "🍗 Non-Vegetarian"}
            </p>

            <p>Preparation: {dish.prep_minutes} mins</p>

            <button
              className="add-cart-button"
              onClick={() => addToCart(dish)}
              disabled={loadingDish === dish.id}
            >
              {loadingDish === dish.id
                ? "Adding..."
                : cart[dish.id]
                ? `Added (${cart[dish.id]})`
                : "Add to Cart +"}
            </button>
          </div>
        ))}
      </div>

      <div className="cart-summary">
        <h2>🛒 Your Cart</h2>
        <p>Total Items: {cartCount}</p>
        <p>Total Price: ₹{cartTotal}</p>

        <button
          className="view-cart-button"
          onClick={() => navigate("/cart")}
        >
          View My Cart ({cartCount}) →
        </button>
      </div>
    </div>
  );
}

export default MenuPage;