import { useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  useNavigate,
  useLocation
} from "react-router-dom";

import "./App.css";
import MenuPage from "./MenuPage";
import CartPage from "./CartPage";
import CheckoutPage from"./CheckoutPage";
import OrderTracking from "./OrderTracking";
import AIChat from"./AIChat";
import UserProfile from "./UserProfile";
import OrderHistory from "./OrderHistory";
import AuthPage from "./AuthPage";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function HomePage() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("English");
  const [city, setCity] = useState("");
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isTransitioning, setIsTransitioning] = useState(false);

  async function findRestaurants() {
    setLoading(true);
    setError("");
    setRestaurants([]);

    try {
      const response = await fetch(
        `${API_URL}/api/restaurants/search?city=${encodeURIComponent(city)}`
      );

      if (!response.ok) {
        throw new Error("Unable to fetch restaurants.");
      }

      const data = await response.json();
      setRestaurants(data.restaurants || []);
    } catch (err) {
      console.error("Restaurant Error:", err);
      setError("Could not connect to backend. Please check whether FastAPI is running.");
    } finally {
      setLoading(false);
    }
  }

  async function showMenu(restaurant) {
    setError("");
    setIsTransitioning(true);

    try {
      const response = await fetch(
        `${API_URL}/api/menu/${restaurant.id}`
      );

      if (!response.ok) {
        throw new Error("Unable to load menu.");
      }

      const data = await response.json();

      setTimeout(() => {
        navigate(`/menu/${restaurant.id}`, {
          state: {
            restaurant: restaurant,
            menu: data.dishes || []
          }
        });
      }, 1500);

    } catch (err) {
      console.error("Menu Error:", err);
      setError(err.message);
      setIsTransitioning(false);
    }
  }

  return (
    <div className="app">
      {isTransitioning && (
        <div className="magic-fog">
          <div className="fog-text">✨ Preparing your menu...</div>
        </div>
      )}

      <nav className="navbar">


        <div className="logo">
          <img
            src="/twiggy-genie.png"
            alt="Twiggy Genie"
            className="logo-mascot"
          />
          <span>Twiggy Genie</span>
        </div>
        <div className="nav-links">
          <a href="#home">Home</a>

        </div>
        <button
  
  className="cart-nav-button"
  onClick={() => navigate("/cart")}
  >
  🛒 My Cart
</button>

<button onClick={() => navigate("/order-history")}>
  📦 My Orders
</button>

<button onClick={() => navigate("/ai-chat")}>
  🧞 AI Chat
</button>

        
        <button onClick={() => navigate("/profile")}>
   ✨ about myself
</button>
        <button onClick={() => navigate("/auth")}>
  👤 Login / Sign Up
</button>

      </nav>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <p className="tagline">YOUR WISH. OUR GENIE.</p>

            <h1>
              Delicious food,<span> magical delivery!</span>
            </h1>

            <p className="description">
              Tell Twiggy what you crave. Your AI food genie
              understands your taste and finds the perfect meal.
            </p>



            <p className="hero-note">
              ✨ Your Wish. Our Genie. Deliciously Delivered!
            </p>
          </div>

          <div className="genie-image">
            <img
              src="/twiggy-genie.png"
              alt="Twiggy Genie Mascot"
              className="genie-mascot"
            />
          </div>
        </section>

        <section className="features" id="restaurants">
          <h2>Find Restaurants Near You to explore💙 </h2>
          

          <div className="search-box">
            <input
              type="text"
              placeholder="Enter city (e.g. Hyderabad)"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />

            <button onClick={findRestaurants} disabled={loading}>
              {loading ? "Searching..." : "Search Restaurants"}
            </button>
          </div>

          {error && <p>{error}</p>}

          <div className="feature-grid">
            {restaurants.map((restaurant) => (
              <div
                className="feature-card"
                key={restaurant.id}
                onClick={() => showMenu(restaurant)}
                style={{ cursor: "pointer" }}
              >
                <h3>{restaurant.name}</h3>
                <p>{restaurant.cuisine}</p>
                <p>⭐ {restaurant.rating}</p>
                <p>{restaurant.city}</p>
                <p>{restaurant.matching_dishes_count} matching dishes</p>
              </div>
            ))}
          </div>

          {restaurants.length === 0 && !loading && !error && (
            <p>Search your city to discover restaurants!</p>
          )}
        </section>

        <section className="assistant-section" id="assistant">
          <h2>Meet Your Food Genie!🧞</h2>
        
            <p>
               Tell your Genie what you are craving and get
              personalized food recommendations!
          </p>
          
          <button
  onClick={() => navigate("/ai-chat")}
>
  🧞 Chat with AI Genie
</button>

        </section>
      </main>

      <footer>
        <p>© 2026 Twiggy Genie | Made with ❤️ for food lovers</p>
      </footer>
    </div>
  );
}

function RestaurantMenu() {
  const navigate = useNavigate();
  const location = useLocation();

  const restaurant = location.state?.restaurant;
  const menu = location.state?.menu || [];

  if (!restaurant) {
    return (
      <div className="menu-page">
        <h2>Menu details are not available.</h2>
        <button
          className="back-button"
          onClick={() => navigate("/")}
        >
          ← Back to Restaurants
        </button>
      </div>
    );
  }

  return (
    <MenuPage
      restaurant={restaurant}
      menu={menu}
      onBack={() => navigate("/")}
    />
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/menu/:restaurantId" element={<RestaurantMenu />} />
        <Route path="/cart"element={<CartPage/>} />
        <Route path="checkout"element={<CheckoutPage/>} />
        <Route path="/track-order/:orderId"element={<OrderTracking/>}/>
        
<Route path="/order-history" element={<OrderHistory />} />
        <Route path="/ai-chat"element={<AIChat/>}/>
        <Route path="/profile" element={<UserProfile />} />
       <Route path="/auth" element={<AuthPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;