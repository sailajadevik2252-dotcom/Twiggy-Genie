import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./CartPage.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function CartPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updatingDish, setUpdatingDish] = useState(null);

  const getToken = () => localStorage.getItem("twiggy_token");

  const fetchCart = async () => {
    try {
      const token = getToken();

      const response = await fetch(`${API_URL}/api/cart/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load cart");
      }

      setCart(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  async function updateQuantity(item, newQuantity) {
    if (newQuantity < 1) return;

    setUpdatingDish(item.dish_id);
    setMessage("");
    setError("");

    try {
      const token = getToken();

      const response = await fetch(
        `${API_URL}/api/cart/update?dish_id=${encodeURIComponent(item.dish_id)}&quantity=${newQuantity}`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update quantity");
      }

      setCart(data.cart);
      setMessage("Quantity updated successfully! 💙");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setUpdatingDish(null);
    }
  }

  async function removeItem(dishId) {
    setUpdatingDish(dishId);
    setMessage("");
    setError("");

    try {
      const token = getToken();

      const response = await fetch(
        `${API_URL}/api/cart/remove/${encodeURIComponent(dishId)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to remove item");
      }

      setCart(data.cart);
      setMessage("Dish removed from cart! 🗑️");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setUpdatingDish(null);
    }
  }

  if (loading) {
    return (
      <div className="cart-page">
        <h2>Loading your cart...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="cart-page">
        <h2>{error}</h2>
        <button onClick={() => navigate("/")}>Back to Home</button>
      </div>
    );
  }

  const items = cart?.items || [];

  return (
    <div className="cart-page">
      <button className="cart-back" onClick={() => navigate("/")}>
        ← Continue Shopping
      </button>

      <h1>My Shopping Cart 🛒</h1>
      <p>Your delicious choices are waiting!</p>

      {message && <p className="cart-message">{message}</p>}

      {items.length === 0 ? (
        <div className="empty-cart">
          <h2>Your cart is empty 🍽️</h2>
          <p>Let your Genie find something delicious.</p>
          <button onClick={() => navigate("/")}>
            Explore Restaurants
          </button>
        </div>
      ) : (
        <>
          <div className="cart-items">
            {items.map((item) => (
              <div className="cart-item" key={item.dish_id}>
                <div>
                  <h3>{item.name}</h3>
                  <p>₹{item.price} each</p>

                  <div className="quantity-controls">
                    <button
                      onClick={() =>
                        updateQuantity(item, item.quantity - 1)
                      }
                      disabled={
                        item.quantity <= 1 ||
                        updatingDish === item.dish_id
                      }
                    >
                      −
                    </button>

                    <span>{item.quantity}</span>

                    <button
                      onClick={() =>
                        updateQuantity(item, item.quantity + 1)
                      }
                      disabled={updatingDish === item.dish_id}
                    >
                      +
                    </button>
                  </div>

                  <button
                    className="remove-item-button"
                    onClick={() => removeItem(item.dish_id)}
                    disabled={updatingDish === item.dish_id}
                  >
                    Remove 🗑️
                  </button>
                </div>

                <strong>₹{item.subtotal}</strong>
              </div>
            ))}
          </div>

          <div className="cart-total">
            <h3>Total Items: {cart.total_items}</h3>
            <h2>Grand Total: ₹{cart.total_price}</h2>

            <button onClick={() => navigate("/checkout")}>
              Proceed to Checkout →
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default CartPage;