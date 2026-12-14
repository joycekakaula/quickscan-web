import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getOverview } from "../services/superApi";
import "../styles/dashboard.css";

const TYPE_LABELS = { hotel: "Hotel", lodge: "Lodge", restaurant: "Restaurant" };

export default function SuperOverviewPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    getOverview().then(setData).catch(() => setError(true));
  }, []);

  if (error) return <p>Could not load the overview. Please try again.</p>;
  if (!data) return <p>Loading...</p>;

  const { totals, businesses } = data;
  const money = (n) => `K${n.toLocaleString()}`;

  return (
    <>
      <section className="dash-stats">
        <div className="dash-stat">
          <div className="dash-stat-icon">🏨</div>
          <div>
            <p>Businesses</p>
            <strong>{totals.businesses}</strong>
          </div>
        </div>
        <div className="dash-stat">
          <div className="dash-stat-icon">✅</div>
          <div>
            <p>Active</p>
            <strong>{totals.active}</strong>
          </div>
        </div>
        <div className="dash-stat">
          <div className="dash-stat-icon">⏸️</div>
          <div>
            <p>Switched off</p>
            <strong>{totals.inactive}</strong>
          </div>
        </div>
        <div className="dash-stat">
          <div className="dash-stat-icon">💰</div>
          <div>
            <p>Monthly subscriptions</p>
            <strong>{money(totals.monthlyIncome)}</strong>
          </div>
        </div>
      </section>

      <section className="dash-attention">
        <div className="dash-attention-card">
          <strong>{totals.pendingBookings}</strong>
          <span>booking requests waiting for a business to confirm</span>
        </div>
        <div className="dash-attention-card">
          <strong>{totals.pendingRequests}</strong>
          <span>guest requests waiting across all businesses</span>
        </div>
      </section>

      <section className="dash-card dash-section">
        <h3>Businesses on the platform</h3>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Business</th>
                <th>Type</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Bookings</th>
                <th>Guest requests</th>
              </tr>
            </thead>
            <tbody>
              {businesses.map((b) => (
                <tr key={b.slug}>
                  <td><strong>{b.name}</strong></td>
                  <td>{TYPE_LABELS[b.type] || b.type}</td>
                  <td>{b.plan}</td>
                  <td>
                    <span className={`status-pill ${b.status === "active" ? "confirmed" : "declined"}`}>
                      {b.status === "active" ? "Active" : "Off"}
                    </span>
                  </td>
                  <td>{b.bookings} ({b.pendingBookings} waiting)</td>
                  <td>{b.requests} ({b.pendingRequests} waiting)</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ marginTop: 14, fontSize: "0.85rem" }}>
          <Link to="/super/businesses" style={{ color: "var(--accent)", fontWeight: 600 }}>
            Manage businesses →
          </Link>
        </p>
      </section>

      <p style={{ color: "var(--muted)", fontSize: "0.8rem" }}>
        Subscription amounts use sample plan prices. The Super Admin sees summary counts only,
        never a guest's personal details.
      </p>
    </>
  );
}