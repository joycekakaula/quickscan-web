import { useEffect, useState } from "react";
import { getRequests, updateRequestStatus } from "../services/adminApi";
import { getHotel } from "../services/api";
import "../styles/dashboard.css";
import "../styles/bookings.css";

const FILTERS = ["all", "pending", "in progress", "completed", "declined"];

function pillClass(status) {
  return `status-pill ${status.replace(" ", "-")}`;
}

function label(status) {
  return status === "all" ? "All" : status.charAt(0).toUpperCase() + status.slice(1);
}

export default function RequestsPage() {
  const [requests, setRequests] = useState([]);
  const [spot, setSpot] = useState("Room"); // "Room" for a hotel, "Table" for a restaurant
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [filter, setFilter] = useState("all");
  const [type, setType] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    Promise.all([getRequests(), getHotel()])
      .then(([r, b]) => {
        setRequests(r);
        setSpot(b.spotLabel || "Room");
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  async function changeStatus(item, status) {
    if (
      status === "declined" &&
      !window.confirm(`Decline ${item.reference} from ${spot.toLowerCase()} ${item.room}?`)
    ) {
      return;
    }

    setBusyId(item.id);
    setMessage(null);
    try {
      const updated = await updateRequestStatus(item.id, status);
      setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setSelected((cur) => (cur && cur.id === updated.id ? updated : cur));
      setMessage({ text: `${updated.reference} is now ${updated.status}.` });
    } catch {
      setMessage({ text: "Could not update the request. Please try again.", error: true });
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <p>Loading...</p>;
  if (error) return <p>Could not load requests. Please try again.</p>;

  const types = ["all", ...new Set(requests.map((r) => r.type))];
  const count = (s) => (s === "all" ? requests.length : requests.filter((r) => r.status === s).length);

  const q = search.trim().toLowerCase();
  const visible = requests.filter((r) => {
    const okStatus = filter === "all" || r.status === filter;
    const okType = type === "all" || r.type === type;
    const okSearch =
      !q ||
      r.guestName.toLowerCase().includes(q) ||
      r.reference.toLowerCase().includes(q) ||
      r.room.toLowerCase().includes(q);
    return okStatus && okType && okSearch;
  });

  function actionsFor(r, inWindow = false) {
    const busy = busyId === r.id;
    return (
      <div className={inWindow ? "modal-actions" : "row-actions"}>
        {!inWindow && (
          <button className="act-btn" onClick={() => setSelected(r)}>View</button>
        )}
        {r.status === "pending" && (
          <>
            <button className="act-btn confirm" disabled={busy} onClick={() => changeStatus(r, "in progress")}>
              Accept
            </button>
            <button className="act-btn danger" disabled={busy} onClick={() => changeStatus(r, "declined")}>
              Decline
            </button>
          </>
        )}
        {r.status === "in progress" && (
          <button className="act-btn confirm" disabled={busy} onClick={() => changeStatus(r, "completed")}>
            Mark complete
          </button>
        )}
        {inWindow && (
          <button className="act-btn" onClick={() => setSelected(null)}>Close</button>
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
              {label(f)}
              <span>{count(f)}</span>
            </button>
          ))}
        </div>

        <div className="filter-tabs">
          <select
            className="search-box"
            style={{ minWidth: 0 }}
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {types.map((t) => (
              <option key={t} value={t}>
                {t === "all" ? "All types" : t}
              </option>
            ))}
          </select>

          <input
            className="search-box"
            placeholder={`Search guest, reference or ${spot.toLowerCase()}`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <section className="dash-card">
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Type</th>
                <th>Guest</th>
                <th>{spot}</th>
                <th>Team</th>
                <th>Received</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan="8" className="empty-row">No requests match.</td>
                </tr>
              ) : (
                visible.map((r) => (
                  <tr key={r.id}>
                    <td>{r.reference}</td>
                    <td>{r.type}</td>
                    <td>{r.guestName}</td>
                    <td>{r.room}</td>
                    <td>{r.team}</td>
                    <td>{r.time}</td>
                    <td><span className={pillClass(r.status)}>{r.status}</span></td>
                    <td>{actionsFor(r)}</td>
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
                <span className={pillClass(selected.status)}>{selected.status}</span>
              </div>
              <button className="modal-close" onClick={() => setSelected(null)} aria-label="Close">
                ✕
              </button>
            </div>

            <div className="detail-line"><span>Type</span><span>{selected.type}</span></div>
            <div className="detail-line"><span>Guest</span><span>{selected.guestName}</span></div>
            <div className="detail-line"><span>{spot}</span><span>{selected.room}</span></div>
            <div className="detail-line"><span>Team</span><span>{selected.team}</span></div>
            <div className="detail-line"><span>Received</span><span>{selected.time}</span></div>

            {selected.details.map((d) => (
              <div key={d.label} className="detail-line">
                <span>{d.label}</span>
                <span>{d.value}</span>
              </div>
            ))}

            {selected.notes && (
              <div className="detail-notes">
                <strong>Guest notes:</strong> {selected.notes}
              </div>
            )}

            {actionsFor(selected, true)}
          </div>
        </div>
      )}
    </>
  );
}