import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { getHotel } from "../services/api";
import { ROLE_LABELS } from "../data/roles";
import "../styles/admin.css";

const links = [
  { to: "/admin", page: "dashboard", label: "Dashboard", icon: "🏠", end: true },
  { to: "/admin/bookings", page: "bookings", label: "Bookings", icon: "📅" },
  { to: "/admin/requests", page: "requests", label: "Requests", icon: "🛎️" },
  { to: "/admin/rooms", page: "rooms", label: "Rooms", icon: "🛏️" },
  { to: "/admin/services", page: "services", label: "Services", icon: "🧺" },
  { to: "/admin/menu", page: "menu", label: "Menu", icon: "🍽️" },
  { to: "/admin/qr-codes", page: "qr-codes", label: "QR Codes", icon: "🔳" },
  { to: "/admin/analytics", page: "analytics", label: "Analytics", icon: "📈" },
  { to: "/admin/activity", page: "activity", label: "Activity Log", icon: "📝" },
  { to: "/admin/team", page: "team", label: "Team", icon: "👥" },
  { to: "/admin/settings", page: "settings", label: "Settings", icon: "⚙️" },
];

const pendingCount = 3; // sample number, will come from the backend later

// Gives the dashboard the business's own colours
function applyBrand(brand) {
  if (!brand) return;
  const root = document.documentElement.style;
  root.setProperty("--accent", brand.accent);
  root.setProperty("--accent-dark", brand.accentDark);
  root.setProperty("--accent-soft", brand.accentSoft);
}

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const [business, setBusiness] = useState(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout, can } = useAuth();

  // The business this staff member belongs to: name and colours
  useEffect(() => {
    applyBrand(user.brand);
    getHotel()
      .then((b) => {
        setBusiness(b);
        applyBrand(b.brand);
      })
      .catch(() => {});
  }, [user]);

  const allowed = links.filter((l) => can(l.page));

  const current = allowed.find((l) =>
    l.end ? pathname === l.to : pathname.startsWith(l.to)
  );
  const title = current ? current.label : "Admin";

  const businessName = business ? business.name : user.businessName;

  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

  function handleLogout() {
    logout();
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="admin">
      <aside className={`admin-sidebar ${open ? "open" : ""}`}>
        <div className="admin-brand">
          <h2>{businessName}</h2>
          <span>Business dashboard</span>
        </div>

        <nav className="admin-nav">
          {allowed.map((l) => (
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
          Powered by <strong>QuickScan</strong>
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
            <div className="admin-bell">
              🔔
              {pendingCount > 0 && (
                <span className="admin-bell-count">{pendingCount}</span>
              )}
            </div>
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
                  {ROLE_LABELS[user.role]}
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