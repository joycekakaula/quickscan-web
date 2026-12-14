import { useEffect, useState } from "react";
import { getAnalytics } from "../services/analyticsApi";
import "../styles/dashboard.css";
import "../styles/bookings.css";
import "../styles/analytics.css";

function percent(n) {
  return n === null || n === undefined ? "-" : `${Math.round(n)}%`;
}

function duration(minutes) {
  if (minutes === null || minutes === undefined) return "Not enough data yet";
  if (minutes < 60) return `${Math.max(1, Math.round(minutes))} min`;
  const hours = minutes / 60;
  return hours < 48 ? `${hours.toFixed(1)} hours` : `${(hours / 24).toFixed(1)} days`;
}

export default function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    getAnalytics(days)
      .then(setData)
      .catch(() => setError(true));
  }, [days]);

  if (error) return <p>Could not load the analytics. Please try again.</p>;
  if (!data) return <p>Loading...</p>;

  const { totals, funnel, rates, requests, bookings, topRooms, scanSources } = data;
  const isRestaurant = data.type === "restaurant";
  const top = Math.max(...funnel.map((f) => f.value), 1);

  return (
    <>
      {data.sample && (
        <div className="analytics-banner">
          These are example figures so you can see how the page works. Numbers from real guest
          visits are added as guests use the pages.
        </div>
      )}

      <div className="page-tools">
        <div className="filter-tabs">
          {[7, 30].map((d) => (
            <button
              key={d}
              className={`filter-tab ${days === d ? "active" : ""}`}
              onClick={() => setDays(d)}
            >
              Last {d} days
            </button>
          ))}
        </div>
      </div>

      <section className="dash-stats">
        <div className="dash-stat">
          <div className="dash-stat-icon">🔳</div>
          <div>
            <p>QR scans</p>
            <strong>{totals.scans}</strong>
          </div>
        </div>

        {isRestaurant ? (
          <>
            <div className="dash-stat">
              <div className="dash-stat-icon">🍽️</div>
              <div>
                <p>Menu views</p>
                <strong>{totals.menuViews}</strong>
              </div>
            </div>
            <div className="dash-stat">
              <div className="dash-stat-icon">🧾</div>
              <div>
                <p>Orders sent</p>
                <strong>{totals.orders}</strong>
              </div>
            </div>
            <div className="dash-stat">
              <div className="dash-stat-icon">✅</div>
              <div>
                <p>Orders completed</p>
                <strong>{percent(requests.completedPct)}</strong>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="dash-stat">
              <div className="dash-stat-icon">🛏️</div>
              <div>
                <p>Room page views</p>
                <strong>{totals.roomViews}</strong>
              </div>
            </div>
            <div className="dash-stat">
              <div className="dash-stat-icon">📅</div>
              <div>
                <p>Booking requests</p>
                <strong>{totals.bookingRequests}</strong>
              </div>
            </div>
            <div className="dash-stat">
              <div className="dash-stat-icon">✅</div>
              <div>
                <p>Confirmed (all time)</p>
                <strong>{totals.confirmedBookings}</strong>
              </div>
            </div>
          </>
        )}
      </section>

      <section className="dash-card dash-section">
        <h3>From scan to booking</h3>
        {funnel.map((f) => (
          <div key={f.label} className="funnel-row">
            <span className="funnel-label">{f.label}</span>
            <div className="funnel-track">
              <div className="funnel-bar" style={{ width: `${(f.value / top) * 100}%` }} />
            </div>
            <span className="funnel-value">{f.value}</span>
          </div>
        ))}
        <p className="analytics-note">
          A guest can view more than one room, so views can be higher than scans.
        </p>
      </section>

      <section className="dash-card dash-section">
        <h3>How often guests go on to the next step</h3>
        <div className="metric-grid">
          {rates.map((r) => (
            <div key={r.label} className="metric">
              <strong>{percent(r.value)}</strong>
              <span>{r.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="dash-card dash-section">
        <h3>How guest requests are handled</h3>
        <div className="metric-grid">
          <div className="metric">
            <strong>{requests.total}</strong>
            <span>Requests received</span>
          </div>
          <div className="metric">
            <strong>{percent(requests.acknowledgedPct)}</strong>
            <span>Accepted or answered</span>
          </div>
          <div className="metric">
            <strong>{percent(requests.completedPct)}</strong>
            <span>Completed</span>
          </div>
          <div className="metric">
            <strong style={{ fontSize: "1.1rem" }}>{duration(requests.medianAcceptMin)}</strong>
            <span>Typical time to accept</span>
          </div>
          <div className="metric">
            <strong style={{ fontSize: "1.1rem" }}>{duration(requests.medianCompleteMin)}</strong>
            <span>Typical time to complete</span>
          </div>
          {!isRestaurant && (
            <div className="metric">
              <strong>{percent(bookings.lostPct)}</strong>
              <span>Bookings cancelled or declined</span>
            </div>
          )}
        </div>
        <p className="analytics-note">
          The times appear once staff accept and complete requests in the Requests page. These figures
          cover all requests, not only the period above.
        </p>
      </section>

      <div className="analytics-two">
        {!isRestaurant && (
          <section className="dash-card">
            <h3>Most viewed rooms</h3>
            {topRooms.length === 0 ? (
              <p className="analytics-note">No room views in this period.</p>
            ) : (
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Room</th>
                    <th>Views</th>
                  </tr>
                </thead>
                <tbody>
                  {topRooms.map((r) => (
                    <tr key={r.name}>
                      <td>{r.name}</td>
                      <td>{r.views}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )}

        <section className="dash-card">
          <h3>Where guests scan from</h3>
          {scanSources.length === 0 ? (
            <p className="analytics-note">No scans in this period.</p>
          ) : (
            <table className="dash-table">
              <thead>
                <tr>
                  <th>QR code</th>
                  <th>Scans</th>
                </tr>
              </thead>
              <tbody>
                {scanSources.map((s) => (
                  <tr key={s.label}>
                    <td>{s.label}</td>
                    <td>{s.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <p className="analytics-note">
        These are counts to set a starting point. Record the numbers before and after any change, and
        do not claim more bookings or time saved until the figures show it.
      </p>
    </>
  );
}