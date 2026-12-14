import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { DEMO_ACCOUNTS } from "../services/authApi";
import { ROLE_LABELS, landingPath } from "../data/roles";
import "../styles/booking.css";
import "../styles/login.css";

// area="business": staff of a hotel, lodge or restaurant
// area="super": the QuickScan platform owners
export default function LoginPage({ area = "business" }) {
  const isSuperArea = area === "super";
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Already logged in: go straight to your own area
  if (user) {
    if (user.role === "superadmin") return <Navigate to="/super" replace />;
    return <Navigate to={landingPath(user.role, user.modules)} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const u = await login(email, password);

      if (isSuperArea && u.role !== "superadmin") {
        logout();
        setError("This account is not a Super Admin account.");
        return;
      }

      if (u.role === "superadmin") {
        navigate("/super", { replace: true });
      } else {
        navigate(landingPath(u.role, u.modules), { replace: true });
      }
    } catch {
      setError("Incorrect email or password.");
    } finally {
      setLoading(false);
    }
  }

  // Test accounts for this area, grouped by the business they belong to
  const accounts = DEMO_ACCOUNTS.filter((a) =>
    isSuperArea ? a.role === "superadmin" : a.role !== "superadmin"
  );
  const groups = {};
  accounts.forEach((a) => {
    if (!groups[a.businessName]) groups[a.businessName] = [];
    groups[a.businessName].push(a);
  });

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>{isSuperArea ? "Super Admin login" : "Staff login"}</h1>
        <p className="login-sub">
          {isSuperArea
            ? "QuickScan platform owners"
            : "Sign in to your business dashboard"}
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <p className="form-error" style={{ marginBottom: 10 }}>{error}</p>}

          <button type="submit" className="btn btn-accent" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <Link to="/" className="login-back">← Back</Link>

        {accounts.length > 0 && (
          <div className="demo-box">
            <strong>Test accounts (sample mode only)</strong>

            {Object.keys(groups).map((groupName) => (
              <div key={groupName} style={{ marginBottom: 10 }}>
                <div style={{ fontWeight: 600, margin: "6px 0" }}>{groupName}</div>
                {groups[groupName].map((a) => (
                  <button
                    key={a.email}
                    type="button"
                    onClick={() => {
                      setEmail(a.email);
                      setPassword(a.password);
                      setError("");
                    }}
                  >
                    {a.role === "superadmin" ? "Owner" : ROLE_LABELS[a.role]}: {a.email}
                  </button>
                ))}
              </div>
            ))}

            <small>Click one to fill the form, then press Sign in.</small>
          </div>
        )}
      </div>
    </div>
  );
}