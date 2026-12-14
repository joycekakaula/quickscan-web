import { useEffect, useState } from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import HomePage from "./pages/HomePage";
import RoomDetailsPage from "./pages/RoomDetailsPage";
import BookingPage from "./pages/BookingPage";
import MenuPage from "./pages/MenuPage";
import ServiceRequestPage from "./pages/ServiceRequestPage";
import RoomHubPage from "./pages/RoomHubPage";
import TableRedirect from "./pages/TableRedirect";
import PlatformHome from "./pages/PlatformHome";
import AdminLayout from "./admin/AdminLayout";
import DashboardPage from "./admin/DashboardPage";
import BookingsPage from "./admin/BookingsPage";
import RequestsPage from "./admin/RequestsPage";
import RoomsPage from "./admin/RoomsPage";
import AdminServicesPage from "./admin/AdminServicesPage";
import AdminMenuPage from "./admin/AdminMenuPage";
import QrCodesPage from "./admin/QrCodesPage";
import AnalyticsPage from "./admin/AnalyticsPage";
import ActivityLogPage from "./admin/ActivityLogPage";
import TeamPage from "./admin/TeamPage";
import SettingsPage from "./admin/SettingsPage";
import LoginPage from "./admin/LoginPage";
import SuperLayout from "./super/SuperLayout";
import SuperOverviewPage from "./super/SuperOverviewPage";
import SuperBusinessesPage from "./super/SuperBusinessesPage";
import SuperRegisterPage from "./super/SuperRegisterPage";
import SuperPlansPage from "./super/SuperPlansPage";
import SuperActivityPage from "./super/SuperActivityPage";
import { AuthProvider, RequireAuth, RequireSuper } from "./admin/AuthContext";
import { getBusiness } from "./services/api";
import { getPublicSlug } from "./utils/tenant";
import { track } from "./utils/analytics";

// Gives the page the business's own colours
function applyBrand(brand) {
  if (!brand) return;
  const root = document.documentElement.style;
  root.setProperty("--accent", brand.accent);
  root.setProperty("--accent-dark", brand.accentDark);
  root.setProperty("--accent-soft", brand.accentSoft);
}

function Message({ title, text }) {
  return (
    <div className="container" style={{ padding: "80px 0", textAlign: "center" }}>
      <h2>{title}</h2>
      <p style={{ color: "var(--muted)", margin: "10px 0 20px" }}>{text}</p>
      <a href="/" className="btn btn-accent">Go to QuickScan</a>
    </div>
  );
}

// Which QR code did the guest use to arrive? null means they typed or followed a link.
function entryLabel() {
  const path = window.location.pathname.replace(/^\/b\/[^/]+/, "") || "/";
  const params = new URLSearchParams(window.location.search);

  if (path.startsWith("/room/")) return "Room codes";
  if (path.startsWith("/table/")) return "Table codes";

  if (params.get("src") === "qr") {
    if (path.startsWith("/menu")) return "Menu code";
    if (window.location.hash === "#services") return "Services code";
    return "Reception code";
  }
  return null;
}

// The public page of one business, for example /b/river-grill
function PublicSite({ slug }) {
  const { pathname } = useLocation();
  const [state, setState] = useState({ loading: true, business: null });

  useEffect(() => {
    getBusiness(slug)
      .then((b) => {
        if (b) {
          applyBrand(b.brand);
          document.title = `${b.name} | Powered by QuickScan`;
        }
        setState({ loading: false, business: b });
      })
      .catch(() => setState({ loading: false, business: null }));
  }, [slug]);

  const ready = !state.loading && !!state.business && state.business.status === "active";

  // A scan is counted once per visit, when the guest arrives through a QR code
  useEffect(() => {
    if (!ready) return;
    const entry = entryLabel();
    if (!entry) return;

    const key = `qs_scan_${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // storage not available, count it anyway
    }
    track("scan", { entry });
  }, [ready, slug]);

  // Page views: only the kind of page, never who looked
  useEffect(() => {
    if (!ready) return;

    let m;
    if (pathname === "/") track("home_view");
    else if ((m = pathname.match(/^\/rooms\/(\d+)/))) track("room_view", { roomId: Number(m[1]) });
    else if ((m = pathname.match(/^\/book\/(\d+)/))) track("booking_start", { roomId: Number(m[1]) });
    else if (pathname === "/menu") track("menu_view");
    else if ((m = pathname.match(/^\/request\/(\d+)/))) track("service_form_view", { serviceId: Number(m[1]) });
  }, [pathname, ready]);

  if (state.loading) return <p style={{ padding: 40 }}>Loading...</p>;

  if (!state.business) {
    return <Message title="Business not found" text="Please check the link or scan the QR code again." />;
  }

  if (state.business.status !== "active") {
    return <Message title="Page not available" text="This business page is not available right now." />;
  }

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/rooms/:id" element={<RoomDetailsPage />} />
      <Route path="/book/:id" element={<BookingPage />} />
      <Route path="/menu" element={<MenuPage />} />
      <Route path="/request/:id" element={<ServiceRequestPage />} />
      <Route path="/room/:roomNumber" element={<RoomHubPage />} />
      <Route path="/table/:number" element={<TableRedirect />} />
      <Route path="*" element={<p style={{ padding: 40 }}>Page not found. <Link to="/">Back to home</Link></p>} />
    </Routes>
  );
}

// The QuickScan page, when no business is named in the address
function PlatformSite() {
  return (
    <Routes>
      <Route path="/" element={<PlatformHome />} />
      <Route
        path="*"
        element={
          <Message
            title="Open a business page"
            text="This link does not name a business. Scan a QR code to open a business page."
          />
        }
      />
    </Routes>
  );
}

// The business dashboard: staff of one business
function AdminSite() {
  return (
    <Routes>
      <Route path="/admin/login" element={<LoginPage area="business" />} />

      <Route
        path="/admin"
        element={
          <RequireAuth>
            <AdminLayout />
          </RequireAuth>
        }
      >
        <Route index element={<RequireAuth page="dashboard"><DashboardPage /></RequireAuth>} />
        <Route path="bookings" element={<RequireAuth page="bookings"><BookingsPage /></RequireAuth>} />
        <Route path="requests" element={<RequireAuth page="requests"><RequestsPage /></RequireAuth>} />
        <Route path="rooms" element={<RequireAuth page="rooms"><RoomsPage /></RequireAuth>} />
        <Route path="services" element={<RequireAuth page="services"><AdminServicesPage /></RequireAuth>} />
        <Route path="menu" element={<RequireAuth page="menu"><AdminMenuPage /></RequireAuth>} />
        <Route path="qr-codes" element={<RequireAuth page="qr-codes"><QrCodesPage /></RequireAuth>} />
        <Route path="analytics" element={<RequireAuth page="analytics"><AnalyticsPage /></RequireAuth>} />
        <Route path="activity" element={<RequireAuth page="activity"><ActivityLogPage /></RequireAuth>} />
        <Route path="team" element={<RequireAuth page="team"><TeamPage /></RequireAuth>} />
        <Route path="settings" element={<RequireAuth page="settings"><SettingsPage /></RequireAuth>} />
      </Route>

      <Route path="*" element={<p style={{ padding: 40 }}>Page not found.</p>} />
    </Routes>
  );
}

// The Super Admin: the QuickScan platform owners
function SuperSite() {
  return (
    <Routes>
      <Route path="/super/login" element={<LoginPage area="super" />} />

      <Route
        path="/super"
        element={
          <RequireSuper>
            <SuperLayout />
          </RequireSuper>
        }
      >
        <Route index element={<SuperOverviewPage />} />
        <Route path="businesses" element={<SuperBusinessesPage />} />
        <Route path="register" element={<SuperRegisterPage />} />
        <Route path="plans" element={<SuperPlansPage />} />
        <Route path="activity" element={<SuperActivityPage />} />
      </Route>

      <Route path="*" element={<p style={{ padding: 40 }}>Page not found.</p>} />
    </Routes>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const slug = getPublicSlug();
  const isAdmin = /^\/admin(\/|$)/.test(pathname);
  const isSuper = /^\/super(\/|$)/.test(pathname);

  return (
    <AuthProvider>
      {isAdmin ? (
        <AdminSite />
      ) : isSuper ? (
        <SuperSite />
      ) : slug ? (
        <PublicSite slug={slug} />
      ) : (
        <PlatformSite />
      )}
    </AuthProvider>
  );
}