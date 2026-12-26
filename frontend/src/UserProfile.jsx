
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function UserProfile() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [diet, setDiet] = useState("veg");
  const [allergens, setAllergens] = useState([]);
  const [showOther, setShowOther] = useState(false);
  const [otherAllergen, setOtherAllergen] = useState("");
  const [city, setCity] = useState("Hyderabad");
  const [budget, setBudget] = useState(500);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const allergyOptions = [
    "peanuts",
    "gluten",
    "dairy",
    "soy",
    "eggs",
    "shellfish",
  ];

  function handleAllergenChange(allergen) {
    setAllergens((prev) =>
      prev.includes(allergen)
        ? prev.filter((item) => item !== allergen)
        : [...prev, allergen]
    );
  }

  async function createProfile(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const additionalAllergens = otherAllergen
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);

    const finalAllergens = [
      ...new Set([
        ...allergens,
        ...(showOther ? additionalAllergens : []),
      ]),
    ];
    console.log("budget entered in profile:",budget);

    try {
      const response = await fetch(`${API_URL}/api/eval/token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          diet,
          allergens: finalAllergens,
          city,
          budget: Number(budget),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to create profile.");
      }

      localStorage.setItem("twiggy_token", data.token);
      localStorage.setItem("twiggy_username", username.trim());
      localStorage.setItem(
  "twiggy_profile",
  JSON.stringify({
    username: username.trim(),
    diet,
    allergens: finalAllergens,
    city,
    budget: Number(budget),
  })
);

      alert(`Welcome to Twiggy Genie, ${username.trim()}! 💙`);
      navigate("/ai-chat");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="profile-page">
      <div className="profile-card">

  <button
    type="button"
    className="profile-back-button"
    onClick={() => navigate("/")}
  >
    ← Back to Home
  </button>

        <h1>🧞 Create Your Food Profile</h1>

        <p>Tell Twiggy Genie about your food preferences!</p>

        <form onSubmit={createProfile}>

          {/* Username */}
          <label>Your Username</label>

          <input
            type="text"
            placeholder="Enter your username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            minLength={2}
            required
          />

          {/* Diet */}
          <label>Choose Your Diet</label>

          <select
            value={diet}
            onChange={(e) => setDiet(e.target.value)}
          >
            <option value="veg">Vegetarian</option>
            <option value="jain">Jain</option>
            <option value="eggetarian">Eggetarian</option>
            <option value="nonveg">Non-Vegetarian</option>
          </select>

          {/* Allergies */}
          <label>Food Allergies</label>

          <div className="allergy-options">

            {allergyOptions.map((allergen) => (
              <label key={allergen}>
                <input
                  type="checkbox"
                  checked={allergens.includes(allergen)}
                  onChange={() => handleAllergenChange(allergen)}
                />
                {allergen}
              </label>
            ))}

            <label>
              <input
                type="checkbox"
                checked={showOther}
                onChange={(e) => {
                  setShowOther(e.target.checked);
                  if (!e.target.checked) {
                    setOtherAllergen("");
                  }
                }}
              />
              Other
            </label>

          </div>

          {showOther && (
            <div className="other-allergy-field">
              <label>Enter Other Allergies</label>

              <input
                type="text"
                placeholder="Example: sesame, mustard, corn"
                value={otherAllergen}
                onChange={(e) => setOtherAllergen(e.target.value)}
              />

              <small>Separate multiple allergies using commas.</small>
            </div>
          )}

          {/* City */}
          <label>Select Your City</label>

          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
          >
            <option value="Hyderabad">Hyderabad</option>
            <option value="Bengaluru">Bengaluru</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Delhi">Delhi</option>
            <option value="Chennai">Chennai</option>
            <option value="Pune">Pune</option>
          </select>

          {/* Budget */}
          <label>Your Budget (₹)</label>

          <input
            type="number"
            min="1"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            required
          />

          {error && (
            <p className="profile-error">{error}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading
              ? "Creating Profile..."
              : "Create My Profile 💙"}
          </button>

        </form>
      </div>
    </div>
  );
}

export default UserProfile;
