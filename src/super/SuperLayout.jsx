import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../admin/AuthContext";
import "../styles/admin.css";

const links = [
  { to: "/super", label: "Overview", icon: "📊", end: true },
  { to: "/super/businesses", label: "Businesses", icon: "🏨" },
  { to: "/super/register", label: "Register business", icon: "➕" },
  { to: "/super/plans", label: "Plans and billing", icon: "💳" },
  { to: "/super/activity", label: "Activity", icon: "📝" },
];

export default function SuperLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // The Super Admin always uses QuickScan's own colours
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--accent", "#2563eb");
    root.setProperty("--accent-dark", "#1d4ed8");
    root.setProperty("--accent-soft", "#eaf1ff");
  }, []);

  const current = links.find((l) =>
    l.end ? pathname === l.to : pathname.startsWith(l.to)
  );
  const title = current ? current.label : "Super Admin";

  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

  function handleLogout() {
    logout();
    navigate("/super/login", { replace: true });
  }

  return (
    <div className="admin">
      <aside className={`admin-sidebar ${open ? "open" : ""}`}>
        <div className="admin-brand">
          <h2>QuickScan</h2>
          <span>Super Admin</span>
        </div>

        <nav className="admin-nav">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => (isActive ? "active" : "")}
              onClick={() => setOpen(false)}
            >
              <span className="admin-nav-icon">{l.icon}</span>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <button className="admin-logout" onClick={handleLogout}>
          <span className="admin-nav-icon">🚪</span>
          Logout
        </button>

        <div className="admin-powered">
          Platform owners only
        </div>
      </aside>

      <div
        className={`admin-overlay ${open ? "show" : ""}`}
        onClick={() => setOpen(false)}
      />

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              className="admin-menu-btn"
              onClick={() => setOpen(!open)}
              aria-label="Toggle menu"
            >
              ☰
            </button>
            <h1 className="admin-page-title">{title}</h1>
          </div>

          <div className="admin-topbar-right">
            <div className="admin-user">
              <div className="admin-avatar">{initials}</div>
              <span className="admin-user-name">
                {user.name}
                <span
                  style={{
                    display: "block",
                    fontSize: "0.72rem",
                    fontWeight: 400,
                    color: "var(--muted)",
                  }}
                >
                  Super Admin
                </span>
              </span>
            </div>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}