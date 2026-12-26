
import { useState, useEffect } from "react";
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
  const [isExistingProfile, setIsExistingProfile] = useState(false);

  const allergyOptions = [
    "peanuts",
    "gluten",
    "dairy",
    "soy",
    "eggs",
    "shellfish",
  ];

  // Load previously saved profile
  useEffect(() => {
    const savedProfile = localStorage.getItem("twiggy_profile");

    if (savedProfile) {
      try {
        const profile = JSON.parse(savedProfile);

        setUsername(profile.username || "");
        setDiet(profile.diet || "veg");
        setCity(profile.city || "Hyderabad");
        setBudget(profile.budget ?? 500);

        const savedAllergens = profile.allergens || [];

        setAllergens(
          savedAllergens.filter((item) =>
            allergyOptions.includes(item)
          )
        );

        const otherAllergies = savedAllergens.filter(
          (item) => !allergyOptions.includes(item)
        );

        setOtherAllergen(otherAllergies.join(", "));
        setShowOther(otherAllergies.length > 0);
        setIsExistingProfile(true);
      } catch (err) {
        console.error("Unable to load profile:", err);
      }
    }
  }, []);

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

  const profile = {
    username: username.trim(),
    diet,
    allergens: finalAllergens,
    city,
    budget: Number(budget),
  };

  const token = localStorage.getItem("twiggy_token");

  try {
    const response = await fetch(
      token
        ? `${API_URL}/api/eval/profile`
        : `${API_URL}/api/eval/token`,
      {
        method: token ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token
            ? { Authorization: `Bearer ${token}` }
            : {}),
        },
        body: JSON.stringify({
          diet,
          allergens: finalAllergens,
          city,
          budget: Number(budget),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Unable to save profile.");
    }

    // Only create/store a token for a new profile.
    if (!token && data.token) {
      localStorage.setItem("twiggy_token", data.token);
    }

    localStorage.setItem("twiggy_username", username.trim());
    localStorage.setItem("twiggy_profile", JSON.stringify(profile));

    setIsExistingProfile(true);

    alert(`Profile saved successfully, ${username.trim()}! 💙`);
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

        <h1>
          🧞 {isExistingProfile
            ? "Update Your Food Profile"
            : "Create Your Food Profile"}
        </h1>

        <p>Tell Twiggy Genie about your food preferences!</p>

        <form onSubmit={createProfile}>
          <label>Your Username</label>

          <input
            type="text"
            placeholder="Enter your username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            minLength={2}
            required
          />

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

              <small>
                Separate multiple allergies using commas.
              </small>
            </div>
          )}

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
              ? "Saving Profile..."
              : isExistingProfile
              ? "Update My Profile 💙"
              : "Create My Profile 💙"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default UserProfile;
