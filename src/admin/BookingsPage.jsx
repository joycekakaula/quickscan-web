import { useEffect, useState } from "react";
import { getBookings, updateBookingStatus } from "../services/adminApi";
import { getHotel } from "../services/api";
import "../styles/dashboard.css";
import "../styles/bookings.css";

function formatDate(iso) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const FILTERS = ["all", "pending", "confirmed", "declined", "cancelled"];

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [hotel, setHotel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState(null); // { text, error }

  useEffect(() => {
    Promise.all([getBookings(), getHotel()])
      .then(([b, h]) => {
        setBookings(b);
        setHotel(h);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  async function changeStatus(booking, status) {
    const asks = {
      declined: `Decline booking ${booking.reference} from ${booking.guestName}?`,
      cancelled: `Cancel booking ${booking.reference} for ${booking.guestName}?`,
    };
    if (asks[status] && !window.confirm(asks[status])) return;

    setBusyId(booking.id);
    setMessage(null);
    try {
      const updated = await updateBookingStatus(booking.id, status);
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      setSelected((cur) => (cur && cur.id === updated.id ? updated : cur));
      setMessage({ text: `Booking ${updated.reference} is now ${updated.status}.` });
    } catch {
      setMessage({ text: "Could not update the booking. Please try again.", error: true });
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <p>Loading...</p>;
  if (error || !hotel) return <p>Could not load bookings. Please try again.</p>;

  const money = (n) => `${hotel.currency}${n.toLocaleString()}`;
  const count = (s) => (s === "all" ? bookings.length : bookings.filter((b) => b.status === s).length);

  const q = search.trim().toLowerCase();
  const visible = bookings.filter((b) => {
    const matchesFilter = filter === "all" || b.status === filter;
    const matchesSearch =
      !q ||
      b.guestName.toLowerCase().includes(q) ||
      b.reference.toLowerCase().includes(q) ||
      b.room.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  function actionsFor(b) {
    const busy = busyId === b.id;
    return (
      <div className="row-actions">
        <button className="act-btn" onClick={() => setSelected(b)}>View</button>
        {b.status === "pending" && (
          <>
            <button className="act-btn confirm" disabled={busy} onClick={() => changeStatus(b, "confirmed")}>
              Confirm
            </button>
            <button className="act-btn danger" disabled={busy} onClick={() => changeStatus(b, "declined")}>
              Decline
            </button>
          </>
        )}
        {b.status === "confirmed" && (
          <button className="act-btn danger" disabled={busy} onClick={() => changeStatus(b, "cancelled")}>
            Cancel
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      {message && (
        <div className={`toast ${message.error ? "error" : ""}`}>{message.text}</div>
      )}

      <div className="page-tools">
        <div className="filter-tabs">
          {FILTERS.map((f) => (
            <button
              key={f}
              className={`filter-tab ${filter === f ? "active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
              <span>{count(f)}</span>
            </button>
          ))}
        </div>

        <input
          className="search-box"
          placeholder="Search name, reference or room"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <section className="dash-card">
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Guest</th>
                <th>Room</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Status</th>
                <th>Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan="8" className="empty-row">No bookings match.</td>
                </tr>
              ) : (
                visible.map((b) => (
                  <tr key={b.id}>
                    <td>{b.reference}</td>
                    <td>{b.guestName}</td>
                    <td>{b.room}</td>
                    <td>{formatDate(b.checkIn)}</td>
                    <td>{formatDate(b.checkOut)}</td>
                    <td><span className={`status-pill ${b.status}`}>{b.status}</span></td>
                    <td>{money(b.amount)}</td>
                    <td>{actionsFor(b)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h3>{selected.reference}</h3>
                <span className={`status-pill ${selected.status}`}>{selected.status}</span>
              </div>
              <button className="modal-close" onClick={() => setSelected(null)} aria-label="Close">
                ✕
              </button>
            </div>

            <div className="detail-line"><span>Guest</span><span>{selected.guestName}</span></div>
            <div className="detail-line"><span>Phone</span><span>{selected.phone}</span></div>
            <div className="detail-line"><span>Room type</span><span>{selected.room}</span></div>
            <div className="detail-line"><span>Check In</span><span>{formatDate(selected.checkIn)}</span></div>
            <div className="detail-line"><span>Check Out</span><span>{formatDate(selected.checkOut)}</span></div>
            <div className="detail-line">
              <span>Nights</span><span>{selected.nights}</span>
            </div>
            <div className="detail-line"><span>Guests</span><span>{selected.guests}</span></div>
            <div className="detail-line"><span>Total</span><span>{money(selected.amount)}</span></div>

            {selected.notes && (
              <div className="detail-notes">
                <strong>Guest notes:</strong> {selected.notes}
              </div>
            )}

            <div className="modal-actions">
              {selected.status === "pending" && (
                <>
                  <button
                    className="act-btn confirm"
                    disabled={busyId === selected.id}
                    onClick={() => changeStatus(selected, "confirmed")}
                  >
                    Confirm booking
                  </button>
                  <button
                    className="act-btn danger"
                    disabled={busyId === selected.id}
                    onClick={() => changeStatus(selected, "declined")}
                  >
                    Decline
                  </button>
                </>
              )}
              {selected.status === "confirmed" && (
                <button
                  className="act-btn danger"
                  disabled={busyId === selected.id}
                  onClick={() => changeStatus(selected, "cancelled")}
                >
                  Cancel booking
                </button>
              )}
              <button className="act-btn" onClick={() => setSelected(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}