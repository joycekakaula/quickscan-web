import { Link } from "react-router-dom";

// Shown when someone opens the site without a business link.
// Guests only ever see one business: the one whose QR code they scanned.
export default function PlatformHome() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--navy)",
        color: "var(--white)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 16px",
        textAlign: "center",
      }}
    >
      <div style={{ maxWidth: 480 }}>
        <h1 style={{ fontSize: "3rem" }}>QuickScan</h1>
        <p style={{ opacity: 0.85, marginTop: 6 }}>Scan. Explore. Book. Enjoy.</p>

        <p style={{ marginTop: 32, fontSize: "1.05rem", lineHeight: 1.6 }}>
          To get started, scan the QR code at your hotel, lodge or restaurant.
        </p>

        <p style={{ marginTop: 48, fontSize: "0.85rem", opacity: 0.7 }}>
          <Link to="/admin/login" style={{ color: "var(--accent-soft)" }}>
            Staff login
          </Link>
        </p>
      </div>
    </div>
  );
}