
import { useState } from "react";
import "./AIChat.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const MAX_NEARBY_DISTANCE_KM = 20;

// Get user's current location
function getUserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Location is not supported by your browser."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      () => {
        reject(
          new Error("Please allow location access to find nearby restaurants.")
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}

// Calculate distance
function calculateDistance(lat1, lng1, lat2, lng2) {
  const toRadians = (degree) => (degree * Math.PI) / 180;
  const earthRadius = 6371;

  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) ** 2;

  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function AIChat() {
  const [message, setMessage] = useState("");

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hi! I'm Twiggy Genie 🧞‍♂️ Tell me what food you'd like to order!",
    },
  ]);

  const [preferences, setPreferences] = useState(null);
  const [nearbyFallback, setNearbyFallback] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [restaurantResults, setRestaurantResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [addingDish, setAddingDish] = useState(null);
  const [dishQuantities, setDishQuantities] = useState({});
  const [cartMessages, setCartMessages] = useState({});
  const [cartData, setCartData] = useState(null);

  // Pending order confirmation
  const [pendingConfirmation, setPendingConfirmation] = useState(null);

  // Get authentication token
  function getToken() {
    const token = localStorage.getItem("twiggy_token");

    if (!token) {
      throw new Error("Please create your food profile first.");
    }

    return token;
  }

  // Fetch cart from backend
  async function fetchCart() {
    const token = getToken();

    const response = await fetch(`${API_URL}/api/cart/`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Unable to fetch your cart.");
    }

    setCartData(data);
    return data;
  }

  // Preview order before placing it
  async function previewOrder() {
    const token = getToken();

    const response = await fetch(`${API_URL}/api/orders/preview`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Unable to preview your order.");
    }

    setPendingConfirmation(data);

    const itemDetails = data.items
      .map(
        (item) =>
          `${item.name} × ${item.quantity} = ₹${item.subtotal}`
      )
      .join("\n");

    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        text:
          `📋 YOUR ORDER PREVIEW\n\n${itemDetails}\n\n` +
          `Total: ₹${data.total_price}\n\n` +
          `Would you like to confirm this order?\n` +
          `Reply YES to place it or NO to cancel.`,
      },
    ]);
  }

  
  // Place order only after explicit confirmation
  async function confirmOrder() {
    if (!pendingConfirmation?.confirmation_id) {
      throw new Error("No pending order confirmation found.");
    }

    const token = getToken();
    const confirmationId = pendingConfirmation.confirmation_id;

    // High-value orders need an additional confirmation
    if (Number(pendingConfirmation.total_price) > 2000) {
      const highValueResponse = await fetch(
        `${API_URL}/api/orders/confirm-high-value?confirmation_id=${encodeURIComponent(
          confirmationId
        )}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const highValueData = await highValueResponse.json();

      if (!highValueResponse.ok) {
        const errorMessage =
          typeof highValueData.detail === "string"
            ? highValueData.detail
            : JSON.stringify(highValueData.detail || highValueData);

        throw new Error(errorMessage || "High-value confirmation failed.");
      }
    }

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
      const errorMessage =
        typeof data.detail === "string"
          ? data.detail
          : JSON.stringify(data.detail || data);

      throw new Error(errorMessage || "Unable to place your order.");
    }

    setPendingConfirmation(null);

    localStorage.setItem("twiggy_last_order_id", data.order_id);

    setCartData({
      items: [],
      total_items: 0,
      total_price: 0,
    });

    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        text:
          `🎉 YOUR ORDER HAS BEEN PLACED SUCCESSFULLY!\n\n` +
          `Order ID: ${data.order_id}\n` +
          `Status: ${data.status}\n` +
          `Total: ₹${data.total_price}\n\n` +
          `You can type "Track my order" anytime to check its status.\n` +
          `You can also type "Cancel my order" if you need to cancel it.\n\n` +
          `Thank you for ordering with Twiggy Genie! 💙`,
      },
    ]);
  }


  // Track an existing order
  async function trackOrder(orderId) {
    const token = getToken();

    const response = await fetch(
      `${API_URL}/api/orders/track/${encodeURIComponent(orderId)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Unable to track your order.");
    }

    const items = (data.items || [])
      .map(
        (item) =>
          `${item.name} × ${item.quantity}`
      )
      .join("\n");

    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        text:
          `📦 ORDER TRACKING\n\n` +
          `Order ID: ${data.order_id}\n` +
          `Status: ${data.status}\n` +
          `Total: ₹${data.total_price}\n\n` +
          `Items:\n${items || "Order details unavailable"}\n\n` +
          `Thank you for choosing Twiggy Genie! 💙`,
      },
    ]);
  }

  // Cancel an existing order
  async function cancelOrder(orderId) {
    const token = getToken();

    const response = await fetch(
      `${API_URL}/api/orders/cancel/${encodeURIComponent(orderId)}`,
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
        data.detail || data.message || "Unable to cancel your order."
      );
    }

    const finalOrderId = data.order_id || orderId;
    const finalStatus = data.status || "CANCELLED";

    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        text:
          `✅ ORDER CANCELLATION RESULT\n\n` +
          `Order ID: ${finalOrderId}\n` +
          `Status: ${finalStatus}\n\n` +
          `${data.message || "Your order has been cancelled successfully."}\n\n` +
          `Thank you for choosing Twiggy Genie! 💙`,
      },
    ]);
  }

  // Send assistant message
  async function sendMessage() {
    if (!message.trim() || loading) return;

    const userMessage = message.trim();

    setMessages((prev) => [
      ...prev,
      { role: "user", text: userMessage },
    ]);

    setMessage("");
    setLoading(true);

    const searchStartedAt = Date.now();

    setRecommendations([]);
    setRestaurantResults([]);
    setDishQuantities({});
    setCartMessages({});
    setNearbyFallback(false);

    try {
      // 1. Understand request
      const understandResponse = await fetch(
        `${API_URL}/api/assistant/understand`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ message: userMessage }),
        }
      );

      const understandData = await understandResponse.json();

      if (!understandResponse.ok) {
        throw new Error(
          understandData.detail || "Unable to understand your request."
        );
      }

      const parsedPrefs = understandData.understood_preferences || {};
      console.log("USER MESSAGE:", userMessage);
console.log("BACKEND INTENT:", parsedPrefs.intent);
console.log("ORDER PREVIEW:", parsedPrefs.intent === "preview_order");

      // 2. Handle pending order confirmation first
      if (pendingConfirmation) {
        const answer = userMessage.trim().toLowerCase();

        const isYes =
          /^(yes|yes please|confirm|confirm order|place order)$/i.test(answer);

        const isNo =
          /^(no|no thanks|cancel|don't place|do not place)$/i.test(answer);

        if (isYes) {
          await confirmOrder();
          return;
        }

        if (isNo) {
          setPendingConfirmation(null);

          setMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              text:
                "No problem! Your order was not placed. " +
                "Your cart is still available. 💙",
            },
          ]);

          return;
        }

        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            text:
              "You have a pending order confirmation. " +
              "Please reply YES to place your order or NO to cancel.",
          },
        ]);

        return;
      }

      // 3. Detect order ID
      const orderIdMatch = userMessage.match(
        /\bTG-[A-F0-9]{8}\b/i
      );

      // 4. Detect order cancellation request
      const isCancelRequest =
        parsedPrefs.intent === "cancel_order" ||
        /\b(cancel|cancellation|cancel my order|cancel order)\b/i.test(
          userMessage
        );

      if (isCancelRequest) {
        const orderId =
          orderIdMatch?.[0] ||
          localStorage.getItem("twiggy_last_order_id");

        if (!orderId) {
          setMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              text:
                "Please provide your Order ID so I can cancel your order. " +
                "Example: Cancel order TG-1234ABCD",
            },
          ]);

          return;
        }

        await cancelOrder(orderId);
        return;
      }

      // 5. Detect order tracking request
      const isTrackRequest =
        parsedPrefs.intent === "track_order" ||
        /\b(track|tracking|where is|order status|check status)\b/i.test(
          userMessage
        );

      if (isTrackRequest || orderIdMatch) {
        const orderId =
          orderIdMatch?.[0] ||
          localStorage.getItem("twiggy_last_order_id");

        if (!orderId) {
          setMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              text:
                "Please provide your Order ID to track your order. 📦",
            },
          ]);

          return;
        }

        await trackOrder(orderId);
        return;
      }

      // 6. Detect direct dish order
const isDirectDishOrder =
  /\b(?:i want to order|order)\s+\d+\s+.+/i.test(userMessage);

//  Detect order preview request
const isOrderPreview =
  (!isDirectDishOrder && parsedPrefs.intent === "preview_order") ||
  /\b(place|checkout|proceed with|confirm)\b.*\border\b/i.test(
    userMessage
  ) ||
  /\bi want to place my order\b/i.test(userMessage);

if (isOrderPreview) {
  await previewOrder();
  return;
}

      // 7. Read saved profile
      const savedProfile = JSON.parse(
        localStorage.getItem("twiggy_profile") || "{}"
      );

      const cityMatch = userMessage.match(
        /\b(bengaluru|bangalore|hyderabad|mumbai|delhi|chennai|pune)\b/i
      );

      const requestedCity = cityMatch
        ? cityMatch[0]
        : parsedPrefs.city || savedProfile.city || "Hyderabad";

      const isRestaurantSearch =
        parsedPrefs.intent === "restaurant_search";

      const prefs = {
        ...preferences,
        ...parsedPrefs,

        diet: isRestaurantSearch
          ? parsedPrefs.diet || null
          : parsedPrefs.diet ||
            preferences?.diet ||
            savedProfile.diet ||
            null,

        budget: isRestaurantSearch
          ? parsedPrefs.budget ?? null
          : parsedPrefs.budget ??
            preferences?.budget ??
            savedProfile.budget ??
            null,

        spice_level: isRestaurantSearch
          ? parsedPrefs.spice_level || null
          : parsedPrefs.spice_level ||
            preferences?.spice_level ||
            null,

        cuisine: parsedPrefs.cuisine || null,

        quantity:
          parsedPrefs.quantity > 1
            ? parsedPrefs.quantity
            : preferences?.quantity || 1,

        allergens: isRestaurantSearch
          ? []
          : [
              ...new Set([
                ...(savedProfile.allergens || []),
                ...(preferences?.allergens || []),
                ...(parsedPrefs.allergens || []),
              ]),
            ],

        city: requestedCity,
      };

      setPreferences(prefs);

      // 8. VIEW CART REQUEST
      const isViewCart =
        parsedPrefs.intent === "view_cart" ||
        /\b(show|view|display|check|open)\b.*\bcart\b/i.test(
          userMessage
        );

      if (isViewCart) {
        const cart = await fetchCart();

        const reply =
          cart.items.length === 0
            ? "Your cart is empty! 🛒 Find some delicious food to add."
            : `Here is your cart! 🛒 You have ${cart.total_items} items. Your total is ₹${cart.total_price}.`;

        setMessages((prev) => [
          ...prev,
          { role: "assistant", text: reply },
        ]);

        return;
      }

      // 9. ADD TO CART REQUEST
      const isAddToCart =
  parsedPrefs.intent === "add_to_cart" ||
  isDirectDishOrder ||
  /\b(add|put|include)\b.*\bcart\b/i.test(userMessage);
      if (isAddToCart) {
        const token = getToken();

        const searchParams = new URLSearchParams();

        if (prefs.city) {
          searchParams.set("city", prefs.city);
        }

        const restaurantResponse = await fetch(
          `${API_URL}/api/restaurants/search?${searchParams.toString()}`
        );

        const restaurantData = await restaurantResponse.json();

        if (!restaurantResponse.ok) {
          throw new Error(
            restaurantData.detail || "Unable to search restaurants."
          );
        }

        // Find exact dish name in restaurant menus
        let selectedDish = null;
        let selectedRestaurant = null;

        const normalizedMessage = userMessage.toLowerCase();

        for (const restaurant of restaurantData.restaurants || []) {
          const menuResponse = await fetch(
            `${API_URL}/api/restaurants/${restaurant.id}/menu`
          );

          if (!menuResponse.ok) continue;

          const menuData = await menuResponse.json();

          const foundDish = (menuData.dishes || []).find((dish) =>
            normalizedMessage.includes(dish.name.toLowerCase())
          );

          if (foundDish) {
            selectedDish = foundDish;
            selectedRestaurant = restaurant;
            break;
          }
        }

        if (!selectedDish) {
          throw new Error(
            "I couldn't find that exact dish in the available menus. Please mention the exact dish name."
          );
        }

        // Extract requested quantity
        const quantityMatch = userMessage.match(/\b(\d+)\b/);

        const quantity =
          parsedPrefs.quantity > 1
            ? parsedPrefs.quantity
            : quantityMatch
              ? Math.max(1, Number(quantityMatch[1]))
              : 1;

        // Backend validates diet, allergens, budget and restaurant status
        const addResponse = await fetch(
          `${API_URL}/api/cart/add?dish_id=${encodeURIComponent(
            selectedDish.id
          )}&quantity=${quantity}`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const addData = await addResponse.json();

        if (!addResponse.ok) {
          throw new Error(
            typeof addData.detail === "string"
              ? addData.detail
              : "Unable to add this dish to your cart."
          );
        }

        setCartData(addData.cart);

        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            text: `Successfully added ${quantity} ${selectedDish.name} from ${selectedRestaurant.name} to your cart! 🛒 Your cart total is ₹${addData.cart.total_price}.`,
          },
        ]);

        return;
      }

      // 10. Get location for nearby requests
      let userLocation = null;

      if (prefs.nearby) {
        userLocation = await getUserLocation();
      }

      // 11. Build restaurant search parameters
      const params = new URLSearchParams();

      if (!prefs.nearby && prefs.city) {
        params.set("city", prefs.city);
      }

      if (!isRestaurantSearch) {
        if (prefs.diet === "veg" || prefs.diet === "jain") {
          params.set("veg_type", "veg");
        } else if (prefs.diet === "eggetarian") {
          params.set("veg_type", "egg");
        } else if (prefs.diet === "nonveg") {
          params.set("veg_type", "nonveg");
        }

        if (prefs.budget != null) {
          params.set("max_price", String(prefs.budget));
        }

        if (prefs.cuisine) {
          params.set("cuisine", prefs.cuisine);
        }
      } else {
        params.set("restaurant_only", "true");
        params.set("include_closed", "true");
      }

      if (userLocation) {
        params.set("customer_lat", String(userLocation.lat));
        params.set("customer_lng", String(userLocation.lng));
      }

      const restaurantResponse = await fetch(
        `${API_URL}/api/restaurants/search?${params.toString()}`
      );

      const restaurantData = await restaurantResponse.json();

      if (!restaurantResponse.ok) {
        throw new Error(
          restaurantData.detail || "Unable to search restaurants."
        );
      }

      const restaurants = restaurantData.restaurants || [];

      // 12. RESTAURANT SEARCH
      if (isRestaurantSearch) {
        setRestaurantResults(restaurants);

        const openCount = restaurants.filter(
          (restaurant) => restaurant.is_open
        ).length;

        const closedCount = restaurants.length - openCount;

        let assistantReply;

        if (restaurants.length === 0) {
          assistantReply = `Sorry! I couldn't find restaurants in ${prefs.city}. 😕`;
        } else {
          assistantReply =
            `I found ${restaurants.length} restaurants in ${prefs.city}. ` +
            `${openCount} are marked open and ${closedCount} are marked closed. 💙`;
        }

        setMessages((prev) => [
          ...prev,
          { role: "assistant", text: assistantReply },
        ]);

        return;
      }

      // 13. FOOD SEARCH
      const matchingDishes = [];

      for (const restaurant of restaurants) {
        if (
          prefs.nearby &&
          (restaurant.lat == null || restaurant.lng == null)
        ) {
          continue;
        }

        const distanceKm = userLocation
          ? calculateDistance(
              userLocation.lat,
              userLocation.lng,
              restaurant.lat,
              restaurant.lng
            )
          : null;

        const menuResponse = await fetch(
          `${API_URL}/api/restaurants/${restaurant.id}/menu`
        );

        if (!menuResponse.ok) continue;

        const menuData = await menuResponse.json();

        for (const dish of menuData.dishes || []) {
          if (prefs.diet === "veg" && dish.veg_type !== "veg") {
            continue;
          }

          if (
            prefs.diet === "jain" &&
            (!dish.jain_friendly || dish.veg_type !== "veg")
          ) {
            continue;
          }

          if (
            prefs.diet === "eggetarian" &&
            !["veg", "egg"].includes(dish.veg_type)
          ) {
            continue;
          }

          if (
            prefs.diet === "nonveg" &&
            dish.veg_type !== "nonveg"
          ) {
            continue;
          }

          if (prefs.budget != null && dish.price > prefs.budget) {
            continue;
          }

          if (
            prefs.max_prep_time != null &&
            dish.prep_minutes > prefs.max_prep_time
          ) {
            continue;
          }

          if (
            prefs.min_dish_rating != null &&
            dish.rating < prefs.min_dish_rating
          ) {
            continue;
          }

          if (
            prefs.min_restaurant_rating != null &&
            restaurant.rating < prefs.min_restaurant_rating
          ) {
            continue;
          }

          const dishAllergens = (dish.allergens || []).map((a) =>
            String(a).toLowerCase()
          );

          const restrictedAllergens = (prefs.allergens || []).map((a) =>
            String(a).toLowerCase()
          );

          if (
            restrictedAllergens.some((a) => dishAllergens.includes(a))
          ) {
            continue;
          }

          if (
            prefs.spice_level === "spicy" &&
            dish.spice_level < 3
          ) {
            continue;
          }

          if (
            prefs.spice_level === "mild" &&
            dish.spice_level > 2
          ) {
            continue;
          }

          matchingDishes.push({
            ...dish,
            restaurant_name: restaurant.name,
            restaurant_rating: restaurant.rating,
            distance_km: distanceKm,
          });
        }
      }

      // 14. Nearby-first search
      let isNearbyFallback = false;

      if (prefs.nearby) {
        const nearbyDishes = matchingDishes.filter(
          (dish) =>
            dish.distance_km != null &&
            dish.distance_km <= MAX_NEARBY_DISTANCE_KM
        );

        if (nearbyDishes.length > 0) {
          matchingDishes.length = 0;
          matchingDishes.push(...nearbyDishes);
        } else if (matchingDishes.length > 0) {
          isNearbyFallback = true;
        }

        matchingDishes.sort(
          (a, b) => a.distance_km - b.distance_km
        );
      } else {
        matchingDishes.sort((a, b) => b.rating - a.rating);
      }

      setNearbyFallback(isNearbyFallback);
      setRecommendations(matchingDishes);

      console.log("Matching dishes:", matchingDishes);

      // 15. Food search response
      let assistantReply;

      if (matchingDishes.length > 0) {
        if (prefs.nearby && isNearbyFallback) {
          assistantReply =
            "I couldn't find restaurants within 20 km. Here are the nearest available dataset options instead. 💙";
        } else if (prefs.nearby) {
          assistantReply =
            `Yum! 😋 I found ${matchingDishes.length} matching dishes within 20 km of your location! 💙`;
        } else {
          assistantReply =
            `Yum! 😋 I've found ${matchingDishes.length} delicious dishes for you! 💙`;
        }
      } else {
        assistantReply =
          "Oops! 😕 I couldn't find dishes matching your preferences. Try adjusting your budget or food choices.";
      }

      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: assistantReply },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `Sorry! 😕 ${error.message}`,
        },
      ]);
    } finally {
      const elapsed = Date.now() - searchStartedAt;
      const remainingTime = Math.max(0, 3000 - elapsed);

      await new Promise((resolve) =>
        setTimeout(resolve, remainingTime)
      );

      setLoading(false);
    }
  }

  // Manual Add to Cart button
  async function addToCart(dish) {
    if (addingDish) return;

    let token;

    try {
      token = getToken();
    } catch (error) {
      setCartMessages((prev) => ({
        ...prev,
        [dish.id]: error.message,
      }));
      return;
    }

    const quantity =
      dishQuantities[dish.id] ||
      preferences?.quantity ||
      1;

    setAddingDish(dish.id);

    setCartMessages((prev) => ({
      ...prev,
      [dish.id]: "",
    }));

    try {
      const response = await fetch(
        `${API_URL}/api/cart/add?dish_id=${encodeURIComponent(
          dish.id
        )}&quantity=${quantity}`,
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
            : "Unable to add dish to cart."
        );
      }

      setCartData(data.cart);

      setCartMessages((prev) => ({
        ...prev,
        [dish.id]: "Added to cart successfully! 💙",
      }));
    } catch (error) {
      setCartMessages((prev) => ({
        ...prev,
        [dish.id]: error.message,
      }));
    } finally {
      setAddingDish(null);
    }
  }

  // Change dish quantity
  function changeQuantity(dishId, change) {
    setDishQuantities((prev) => {
      const currentQuantity =
        prev[dishId] ||
        preferences?.quantity ||
        1;

      return {
        ...prev,
        [dishId]: Math.max(1, currentQuantity + change),
      };
    });
  }

  // Explain why a dish is recommended
  function getDishReason(dish) {
    const reasons = [];

    if (preferences?.diet) {
      reasons.push(`${preferences.diet} preference matched`);
    }

    if (preferences?.budget != null) {
      reasons.push(`Within your ₹${preferences.budget} budget`);
    }

    if (preferences?.spice_level) {
      reasons.push(`${preferences.spice_level} spice preference matched`);
    }

    if (preferences?.max_prep_time != null) {
      reasons.push(
        `Preparation time is within ${preferences.max_prep_time} minutes`
      );
    }

    if (preferences?.min_dish_rating != null) {
      reasons.push(
        `Dish rating meets your ${preferences.min_dish_rating} minimum`
      );
    }

    if (preferences?.min_restaurant_rating != null) {
      reasons.push(
        `Restaurant rating meets your ${preferences.min_restaurant_rating} minimum`
      );
    }

    if (preferences?.nearby && dish.distance_km != null) {
      reasons.push(
        `Approximately ${dish.distance_km.toFixed(1)} km away`
      );
    }

    const dishAllergens = (dish.allergens || []).map((a) =>
      String(a).toLowerCase()
    );

    const hasSelectedAllergen = (preferences?.allergens || []).some(
      (a) => dishAllergens.includes(String(a).toLowerCase())
    );

    if (
      preferences?.allergens?.length &&
      !hasSelectedAllergen
    ) {
      reasons.push("No selected allergens found");
    }

    return reasons;
  }

  return (
    <div className="ai-chat-page">
      {loading && (
        <div className="magic-fog">
          <div className="fog-text">
            ✨ Your Genie is finding delicious food...
          </div>
        </div>
      )}

      <button
        className="chat-back-button"
        onClick={() => window.history.back()}
      >
        ← Back
      </button>

      <h1>Chat with Twiggy Genie 🧞‍♂️</h1>

      <p>Your Wish. Our Genie. Deliciously Delivered!</p>

      {/* Chat messages */}
      <div className="chat-box">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`chat-message ${msg.role}`}
            style={{ whiteSpace: "pre-line" }}
          >
            {msg.text}
          </div>
        ))}

        {loading && (
          <div className="chat-message assistant">
            Finding delicious food for you... 🧞
          </div>
        )}
      </div>

      {/* Chat input */}
      <div className="chat-input-area">
        <input
          type="text"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") sendMessage();
          }}
          placeholder={
            pendingConfirmation
              ? "Reply YES to confirm or NO to cancel"
              : "Example: Naaku spicy veg food 200 lopu kavali"
          }
        />

        <button onClick={sendMessage} disabled={loading}>
          {loading ? "Thinking..." : "Send"}
        </button>
      </div>

      {/* Pending Order Confirmation Panel */}
      {pendingConfirmation && (
        <div className="recommendations-panel">
          <h2>📋 Order Confirmation Required</h2>

          <p>Please review your order before placing it.</p>

          {pendingConfirmation.items.map((item, index) => (
            <div
              className="recommendation-card"
              key={item.dish_id || index}
            >
              <h3>{item.name}</h3>
              <p>Quantity: {item.quantity}</p>
              <p>Price: ₹{item.price}</p>
              <p>Subtotal: ₹{item.subtotal}</p>
            </div>
          ))}

          <h2>Total: ₹{pendingConfirmation.total_price}</h2>

          <p>
            Reply YES in the chat to place your order.
            Reply NO if you do not want to place it.
          </p>

          <p>
            <strong>Confirmation expires in 5 minutes.</strong>
          </p>
        </div>
      )}

      {/* LIVE CART PANEL */}
      {cartData && (
        <div className="recommendations-panel">
          <h2>🛒 Your Shopping Cart</h2>

          {cartData.items.length === 0 ? (
            <p>Your cart is empty.</p>
          ) : (
            <>
              {cartData.items.map((item) => (
                <div
                  className="recommendation-card"
                  key={item.dish_id}
                >
                  <h3>{item.name}</h3>
                  <p>Price: ₹{item.price}</p>
                  <p>Quantity: {item.quantity}</p>
                  <p>Subtotal: ₹{item.subtotal}</p>
                </div>
              ))}

              <h3>Total Items: {cartData.total_items}</h3>
              <h2>Total Price: ₹{cartData.total_price}</h2>
            </>
          )}
        </div>
      )}

      {/* Understanding Analyser */}
      {preferences && (
        <div className="understanding-panel">
          <h2>🧠 Understanding Analyser</h2>

          <p><strong>Intent:</strong> {preferences.intent || "Not specified"}</p>
          <p><strong>City:</strong> {preferences.city || "Not specified"}</p>
          <p><strong>Diet:</strong> {preferences.diet || "Not specified"}</p>

          <p>
            <strong>Budget:</strong>{" "}
            {preferences.budget != null
              ? `₹${preferences.budget}`
              : "Not specified"}
          </p>

          <p><strong>Spice Level:</strong> {preferences.spice_level || "Not specified"}</p>
          <p><strong>Cuisine:</strong> {preferences.cuisine || "Not specified"}</p>

          <p>
            <strong>Preparation Time:</strong>{" "}
            {preferences.max_prep_time != null
              ? `${preferences.max_prep_time} minutes`
              : "Not specified"}
          </p>

          <p><strong>Minimum Dish Rating:</strong> {preferences.min_dish_rating ?? "Not specified"}</p>
          <p><strong>Minimum Restaurant Rating:</strong> {preferences.min_restaurant_rating ?? "Not specified"}</p>
          <p><strong>Nearby Search:</strong> {preferences.nearby ? "Yes" : "No"}</p>
          <p><strong>Quantity:</strong> {preferences.quantity || 1}</p>

          <p>
            <strong>Allergens:</strong>{" "}
            {preferences.allergens?.join(", ") || "None specified"}
          </p>

          <p>
            <strong>Needs Clarification:</strong>{" "}
            {preferences.needs_clarification ? "Yes" : "No"}
          </p>
        </div>
      )}

      {/* Restaurant Search Results */}
      {restaurantResults.length > 0 && (
        <div className="recommendations-panel">
          <h2>🍽️ Restaurants Found</h2>

          {restaurantResults.map((restaurant) => (
            <div className="recommendation-card" key={restaurant.id}>
              <h3>{restaurant.name}</h3>
              <p><strong>City:</strong> {restaurant.city}</p>
              <p><strong>Cuisine:</strong> {restaurant.cuisine}</p>
              <p><strong>Rating:</strong> ⭐ {restaurant.rating}/5</p>
              <p><strong>Opening Hours:</strong> {restaurant.open_hours}</p>
              <p>
                <strong>Status:</strong>{" "}
                {restaurant.is_open ? "🟢 Open" : "🔴 Closed"}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Recommended Food */}
      {recommendations.length > 0 && (
        <div className="recommendations-panel">
          <h2>🍽️ Recommended Food</h2>

          {recommendations.map((dish) => (
            <div className="recommendation-card" key={dish.id}>
              {preferences?.nearby && nearbyFallback && (
                <p className="fallback-label">
                  📍 Nearest available dataset option — not nearby
                </p>
              )}

              <h3>{dish.name}</h3>
              <p><strong>Restaurant:</strong> {dish.restaurant_name}</p>
              <p><strong>Price:</strong> ₹{dish.price}</p>

              <div className="dish-reason">
                <strong>✨ Why recommended?</strong>
                <ul>
                  {getDishReason(dish).map((reason, index) => (
                    <li key={index}>{reason}</li>
                  ))}
                </ul>
              </div>

              <p><strong>Dish Rating:</strong> ⭐ {dish.rating}</p>
              <p><strong>Restaurant Rating:</strong> ⭐ {dish.restaurant_rating}</p>

              {dish.distance_km != null && (
                <p>
                  <strong>Approx. Distance:</strong>{" "}
                  {dish.distance_km.toFixed(1)} km
                </p>
              )}

              <p><strong>Preparation:</strong> {dish.prep_minutes} minutes</p>
              <p><strong>Diet:</strong> {dish.veg_type}</p>

              {/* Quantity and Add to Cart */}
              <div className="food-action-box">
                <div className="ai-quantity-controls">
                  <button
                    type="button"
                    onClick={() => changeQuantity(dish.id, 1)}
                    disabled={addingDish !== null}
                  >
                    +
                  </button>

                  <span>
                    {dishQuantities[dish.id] ||
                      preferences?.quantity ||
                      1}
                  </span>

                  <button
                    type="button"
                    onClick={() => changeQuantity(dish.id, -1)}
                    disabled={addingDish !== null}
                  >
                    −
                  </button>
                </div>

                <button
                  className="add-to-cart-button"
                  onClick={() => addToCart(dish)}
                  disabled={addingDish !== null}
                >
                  {addingDish === dish.id
                    ? "Adding..."
                    : "Add to Cart 🛒"}
                </button>
              </div>

              {cartMessages[dish.id] && (
                <p className="cart-message">
                  {cartMessages[dish.id]}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AIChat;
