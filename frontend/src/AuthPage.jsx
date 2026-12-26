
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./AuthPage.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function AuthPage() {
  const navigate = useNavigate();

  const [mode, setMode] = useState("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const endpoint =
      mode === "signup" ? "/api/eval/signup" : "/api/eval/login";

    const body =
      mode === "signup"
        ? { name, email, password }
        : { email, password };

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Something went wrong");
      }

      localStorage.setItem("twiggy_token", data.token);

      if (mode === "signup") {
        localStorage.setItem("twiggy_username", name);
      }

      alert(mode === "signup" ? "Account created successfully!" : "Login successful!");
      navigate(mode === "signup" ? "/profile" : "/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h1>🧞 Twiggy Genie</h1>
        <h2>{mode === "signup" ? "Create Your Account" : "Welcome Back!"}</h2>
        <p>
          {mode === "signup"
            ? "Join us for a magical food experience!"
            : "Login to continue your food journey."}
        </p>

        <div className="auth-tabs">
          <button
            type="button"
            className={mode === "signup" ? "active" : ""}
            onClick={() => {
              setMode("signup");
              setError("");
            }}
          >
            Sign Up
          </button>

          <button
            type="button"
            className={mode === "login" ? "active" : ""}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Login
          </button>
        </div>

        {mode === "signup" && (
          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            minLength="2"
            required
          />
        )}

        <input
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Password (minimum 8 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={mode === "signup" ? "8" : undefined}
          required
        />

        {error && <p className="auth-error">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading
            ? "Please wait..."
            : mode === "signup"
              ? "Create Account"
              : "Login"}
        </button>

        <button
          type="button"
          className="home-button"
          onClick={() => navigate("/")}
        >
          ← Back to Home
        </button>

        <p>
          {mode === "signup"
            ? "Already have an account? "
            : "New to Twiggy Genie? "}
          <Link
            to="#"
            onClick={(e) => {
              e.preventDefault();
              setMode(mode === "signup" ? "login" : "signup");
              setError("");
            }}
          >
            {mode === "signup" ? "Login" : "Sign Up"}
          </Link>
        </p>
      </form>
    </div>
  );
}

export default AuthPage;
