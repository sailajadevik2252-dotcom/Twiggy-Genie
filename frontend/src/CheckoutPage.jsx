
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./CheckoutPage.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function CheckoutPage() {
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [requiresHighValueConfirmation, setRequiresHighValueConfirmation] = useState(false);
  const [showHighValueWarning, setShowHighValueWarning] = useState(false);
  const [confirmationId, setConfirmationId] = useState("");
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);

  const [showOrderMagic, setShowOrderMagic] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [showPaymentScreen, setShowPaymentScreen] = useState(false);
  const [demoTransactionId, setDemoTransactionId] = useState("");

  const token = localStorage.getItem("twiggy_token");

  useEffect(() => {
    async function prepareCheckout() {
      try {
        const cartResponse = await fetch(`${API_URL}/api/cart/`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const cartData = await cartResponse.json();

        if (!cartResponse.ok) {
          throw new Error(cartData.detail || "Unable to load cart.");
        }

        if (!cartData.items || cartData.items.length === 0) {
          throw new Error("Your cart is empty.");
        }

        setCart(cartData);

        const previewResponse = await fetch(
          `${API_URL}/api/orders/preview`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const previewData = await previewResponse.json();

        if (!previewResponse.ok) {
          throw new Error(
            previewData.detail || "Unable to prepare order preview."
          );
        }

        const id =
          previewData.confirmation_id ||
          previewData.confirmationId;

        if (!id) {
          throw new Error(
            "Confirmation ID was not returned by the server."
          );
        }

        setConfirmationId(id);

        setRequiresHighValueConfirmation(
          previewData.requires_reconfirmation === true
        );

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    if (token) {
      prepareCheckout();
    } else {
      setError("Please create your food profile first.");
      setLoading(false);
    }
  }, [token]);

  // Place the order after the required user approval.
  async function confirmOrder() {
    if (!confirmationId) {
      setError("Order confirmation is not ready. Please try again.");
      return;
    }

    setPlacingOrder(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/orders/place?confirmation_id=${encodeURIComponent(
          confirmationId
        )}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to place order.");
      }

      setOrder(data);
      setShowPaymentScreen(false);
      setShowOrderMagic(true);

      setTimeout(() => {
        setShowOrderMagic(false);
      }, 5000);

    } catch (err) {
      setError(err.message);
    } finally {
      setPlacingOrder(false);
    }
  }

  // Simulated online payment for the hackathon demo.
  function simulateDemoPayment() {
    const transactionId = `DEMO-${Date.now()}`;

    setDemoTransactionId(transactionId);
    confirmOrder();
  }

  // Confirm high-value order with the backend.
  async function approveHighValueOrder() {
    setPlacingOrder(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/orders/confirm-high-value?confirmation_id=${encodeURIComponent(confirmationId)}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : data.detail?.error || "Unable to confirm high-value order."
        );
      }

      setRequiresHighValueConfirmation(false);
      setShowHighValueWarning(false);

      if (paymentMethod === "COD") {
        await confirmOrder();
      } else {
        setShowPaymentScreen(true);
      }

    } catch (err) {
      setError(err.message);
    } finally {
      setPlacingOrder(false);
    }
  }

  // Select the next step based on the payment method.
  function proceedToPayment() {
    setError("");

    if (requiresHighValueConfirmation) {
      setShowHighValueWarning(true);
      return;
    }

    if (paymentMethod === "COD") {
      confirmOrder();
    } else {
      setShowPaymentScreen(true);
    }
  }

  // Loading screen
  if (loading) {
    return (
      <div className="checkout-page">
        <h2>Preparing your order preview... ✨</h2>
      </div>
    );
  }

  // High-value order confirmation screen
  if (showHighValueWarning) {
    return (
      <div className="checkout-page">
        <div className="confirmation-box">
          <h1>⚠️ High-Value Order Alert</h1>

          <h2>Your order exceeds ₹2,000!</h2>

          <p>
            Grand Total: ₹{cart?.total_price}
          </p>

          <p>
            Please review your order carefully.
            Do you want to continue with this order?
          </p>

          {error && (
            <p className="checkout-error">{error}</p>
          )}

          <button
            onClick={approveHighValueOrder}
            disabled={placingOrder}
          >
            {placingOrder
              ? "Processing..."
              : "Yes, I want to continue ✓"}
          </button>

          <button
            onClick={() => setShowHighValueWarning(false)}
            disabled={placingOrder}
          >
            No, go back
          </button>
        </div>
      </div>
    );
  }

  // Payment screen
  if (showPaymentScreen) {
    return (
      <div className="checkout-page">
        <div className="payment-section">
          <h2>🧞 Twiggy Genie Secure Payment</h2>

          <p>
            {paymentMethod === "UPI"
              ? "📱 UPI Payment"
              : "💳 Debit / Credit Card Payment"}
          </p>

          <h1>₹{cart?.total_price}</h1>

          <div className="confirmation-box">
            <h3>✨ Demo Payment Mode</h3>
            <p>
              This is a simulated payment for the hackathon demo.
              No real money will be deducted.
            </p>
          </div>

          {paymentMethod === "UPI" && (
            <div className="demo-payment-options">
              <h3>Choose UPI App</h3>
              <p>🟢 Google Pay</p>
              <p>🟣 PhonePe</p>
              <p>🔵 Paytm</p>
            </div>
          )}

          {paymentMethod === "CARD" && (
            <div className="demo-payment-options">
              <h3>Card Payment Demo</h3>
              <p>💳 Test card payment simulation</p>
            </div>
          )}

          <button
            onClick={simulateDemoPayment}
            disabled={placingOrder}
          >
            {placingOrder
              ? "Processing..."
              : "✨ Simulate Successful Payment"}
          </button>

          <button
            onClick={() => setShowPaymentScreen(false)}
            disabled={placingOrder}
          >
            ← Back to Checkout
          </button>
        </div>
      </div>
    );
  }

  // Order success screen
  if (order) {
    return (
      <div className="checkout-page order-success">

        {showOrderMagic && (
          <div className="order-magic-screen">
            <div className="order-magic-content">

              <img
                src="/twiggy-genie.png"
                alt="Twiggy Genie"
                className="order-genie-mascot"
              />

              <h1>✨ Your Wish Has Been Granted! ✨</h1>

              <h2>Your Order is Confirmed! 🎉</h2>

              <p>
                Your Genie is preparing your delicious food...
              </p>

            </div>
          </div>
        )}

        <h1>Order Placed Successfully! 🎉</h1>

        <p>Your Genie is preparing your delicious order.</p>

        <h3>
          Order ID: {order.order_id || order.id || "Confirmed"}
        </h3>

        <p>
          Payment Method: {paymentMethod}
        </p>

        {demoTransactionId && (
          <p>Demo Transaction ID: {demoTransactionId}</p>
        )}

        <button
          onClick={() =>
            navigate(`/track-order/${order.order_id || order.id}`)
          }
        >
          Track My Order 🚚
        </button>

        <button onClick={() => navigate("/")}>
          Back to Home
        </button>
      </div>
    );
  }

  // Main checkout screen
  return (
    <div className="checkout-page">

      <button
        className="checkout-back"
        onClick={() => navigate("/cart")}
      >
        ← Back to Cart
      </button>

      <h1>Review Your Order ✨</h1>

      <p>Please check your items before confirming.</p>

      {error && (
        <p className="checkout-error">{error}</p>
      )}

      {cart && (
        <>
          <div className="checkout-items">
            {cart.items.map((item) => (
              <div className="checkout-item" key={item.dish_id}>
                <div>
                  <h3>{item.name}</h3>
                  <p>Quantity: {item.quantity}</p>
                  <p>₹{item.price} each</p>
                </div>

                <strong>₹{item.subtotal}</strong>
              </div>
            ))}
          </div>

          <div className="confirmation-box">
            <h3>🔐 Order Confirmation ID</h3>
            <p>{confirmationId}</p>
            <small>Your order is ready for your approval.</small>
          </div>

          <div className="payment-section">
            <h2>🧞 Choose Your Payment Magic!</h2>
            <p>Select how you would like to pay.</p>

            <div className="payment-options">

              <div
                className={`payment-card ${
                  paymentMethod === "COD" ? "selected" : ""
                }`}
                onClick={() => setPaymentMethod("COD")}
              >
                <span className="payment-icon">💵</span>

                <div>
                  <h3>Cash on Delivery</h3>
                  <p>Pay when your food arrives.</p>
                </div>

                <span>
                  {paymentMethod === "COD" ? "🔵" : "⚪"}
                </span>
              </div>

              <div
                className={`payment-card ${
                  paymentMethod === "UPI" ? "selected" : ""
                }`}
                onClick={() => setPaymentMethod("UPI")}
              >
                <span className="payment-icon">📱</span>

                <div>
                  <h3>UPI Payment</h3>
                  <p>Google Pay · PhonePe · Paytm</p>
                </div>

                <span>
                  {paymentMethod === "UPI" ? "🔵" : "⚪"}
                </span>
              </div>

              <div
                className={`payment-card ${
                  paymentMethod === "CARD" ? "selected" : ""
                }`}
                onClick={() => setPaymentMethod("CARD")}
              >
                <span className="payment-icon">💳</span>

                <div>
                  <h3>Debit / Credit Card</h3>
                  <p>Demo card payment.</p>
                </div>

                <span>
                  {paymentMethod === "CARD" ? "🔵" : "⚪"}
                </span>
              </div>

            </div>
          </div>

          <div className="checkout-total">
            <h2>Total Items: {cart.total_items}</h2>

            <h1>Grand Total: ₹{cart.total_price}</h1>

            <p>
              By continuing, you authorize us to place this order.
            </p>

            <button
              onClick={proceedToPayment}
              disabled={!confirmationId || placingOrder}
            >
              {placingOrder
                ? "Processing..."
                : paymentMethod === "COD"
                ? "Confirm Order ✓"
                : "Continue to Payment ✨"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default CheckoutPage;
