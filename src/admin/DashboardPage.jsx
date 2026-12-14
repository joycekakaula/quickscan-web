import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDashboard } from "../services/adminApi";
import { getHotel } from "../services/api";
import { useAuth } from "./AuthContext";
import "../styles/dashboard.css";

function formatDate(iso) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function statusClass(status) {
  return `status-pill ${status.replace(" ", "-")}`;
}

function Calendar({ bookings }) {
  const today = new Date();
  const [view, setView] = useState(new Date(today.getFullYear(), today.getMonth(), 1));

  const year = view.getFullYear();
  const month = view.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const marked = new Set(bookings.map((b) => b.checkIn));

  const iso = (d) =>
    `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const isToday = (d) =>
    d === today.getDate() &&
    month === today.getMonth() &&
    year === today.getFullYear();

  const label = view.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <div className="dash-card">
      <div className="cal-head">
        <h3>Booking Calendar</h3>
        <div className="cal-nav">
          <button onClick={() => setView(new Date(year, month - 1, 1))} aria-label="Previous month">‹</button>
          <button onClick={() => setView(new Date(year, month + 1, 1))} aria-label="Next month">›</button>
        </div>
      </div>

      <p style={{ marginBottom: 10, fontWeight: 600 }}>{label}</p>

      <div className="cal-grid">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="cal-dow">{d}</div>
        ))}
        {cells.map((d, i) =>
          d === null ? (
            <div key={`e${i}`} />
          ) : (
            <div
              key={d}
              className={`cal-day ${isToday(d) ? "today" : ""} ${marked.has(iso(d)) ? "has-booking" : ""}`}
            >
              {d}
            </div>
          )
        )}
      </div>
      <p className="cal-note">A blue dot marks a day with a check-in.</p>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [hotel, setHotel] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    Promise.all([getDashboard(), getHotel()])
      .then(([d, h]) => {
        setData(d);
        setHotel(h);
      })
      .catch(() => setError(true));
  }, []);

  if (error) return <p>Could not load the dashboard. Please try again.</p>;
  if (!data || !hotel) return <p>Loading...</p>;

  const { stats, roomStatus, recentBookings, recentRequests, activity } = data;
  const money = (n) => `${hotel.currency}${n.toLocaleString()}`;

  return (
    <>
      <section className="dash-banner">
        <h2>
          Welcome Back <span>{user.name}</span>
        </h2>
        <p>Here is what is happening at {hotel.name} today.</p>
      </section>

      <section className="dash-stats">
        <div className="dash-stat">
          <div className="dash-stat-icon">📅</div>
          <div>
            <p>Total Bookings</p>
            <strong>{stats.totalBookings}</strong>
          </div>
        </div>
        <div className="dash-stat">
          <div className="dash-stat-icon">💰</div>
          <div>
            <p>Confirmed Revenue</p>
            <strong>{money(stats.confirmedRevenue)}</strong>
          </div>
        </div>
        <div className="dash-stat">
          <div className="dash-stat-icon">🛏️</div>
          <div>
            <p>Rooms Booked</p>
            <strong>{stats.roomsBooked}</strong>
          </div>
        </div>
        <div className="dash-stat">
          <div className="dash-stat-icon">👥</div>
          <div>
            <p>Total Guests</p>
            <strong>{stats.totalGuests}</strong>
          </div>
        </div>
      </section>

      <section className="dash-attention">
        <Link to="/admin/bookings" className="dash-attention-card">
          <strong>{stats.pendingBookings}</strong>
          <span>booking requests waiting for confirmation</span>
        </Link>
        <Link to="/admin/requests" className="dash-attention-card">
          <strong>{stats.pendingRequests}</strong>
          <span>guest requests (food, laundry, transfers) waiting</span>
        </Link>
      </section>

      <section className="dash-grid">
        <Calendar bookings={recentBookings} />

        <div className="dash-col">
          <div className="dash-card">
            <h3>Room Status</h3>
            <div className="room-status">
              <div className="room-tile available">
                <strong>{roomStatus.available}</strong>
                <span>Available</span>
              </div>
              <div className="room-tile occupied">
                <strong>{roomStatus.occupied}</strong>
                <span>Occupied</span>
              </div>
              <div className="room-tile maintenance">
                <strong>{roomStatus.maintenance}</strong>
                <span>Maintenance</span>
              </div>
            </div>
          </div>

          <div className="dash-card">
            <h3>Recent Activity</h3>
            <ul className="activity-list">
              {activity.map((a) => (
                <li key={a.id}>
                  <span className={`activity-dot ${a.tone}`} />
                  <span className="activity-text">{a.text}</span>
                  <span className="activity-time">{a.time}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="dash-card dash-section">
        <h3>Recent Bookings</h3>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Guest Name</th>
                <th>Room</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Status</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {recentBookings.map((b) => (
                <tr key={b.id}>
                  <td>{b.reference}</td>
                  <td>{b.guestName}</td>
                  <td>{b.room}</td>
                  <td>{formatDate(b.checkIn)}</td>
                  <td>{formatDate(b.checkOut)}</td>
                  <td><span className={statusClass(b.status)}>{b.status}</span></td>
                  <td>{money(b.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="dash-card dash-section">
        <h3>Recent Requests</h3>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Type</th>
                <th>Guest</th>
                <th>Room</th>
                <th>Status</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {recentRequests.map((r) => (
                <tr key={r.id}>
                  <td>{r.reference}</td>
                  <td>{r.type}</td>
                  <td>{r.guestName}</td>
                  <td>{r.room}</td>
                  <td><span className={statusClass(r.status)}>{r.status}</span></td>
                  <td>{r.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}