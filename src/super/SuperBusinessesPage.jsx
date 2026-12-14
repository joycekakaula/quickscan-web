import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listAllBusinesses, setBusinessStatus } from "../services/superApi";
import { clearRegistered } from "../services/registry";
import "../styles/dashboard.css";
import "../styles/bookings.css";

const SAMPLE_MODE = import.meta.env.VITE_USE_MOCK === "true";
const TYPE_LABELS = { hotel: "Hotel", lodge: "Lodge", restaurant: "Restaurant" };
const FILTERS = ["all", "active", "inactive"];

function formatDate(iso) {
  if (!iso) return "-";
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function SuperBusinessesPage() {
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [busySlug, setBusySlug] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    listAllBusinesses()
      .then(setBusinesses)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  async function toggle(b) {
    const turningOff = b.status === "active";
    if (
      turningOff &&
      !window.confirm(`Switch ${b.name} off? Guests who scan its QR code will see "not available".`)
    ) {
      return;
    }

    setBusySlug(b.slug);
    setMessage(null);
    try {
      const updated = await setBusinessStatus(b.slug, turningOff ? "inactive" : "active");
      setBusinesses((prev) => prev.map((x) => (x.slug === updated.slug ? updated : x)));
      setSelected((cur) => (cur && cur.slug === updated.slug ? updated : cur));
      setMessage({ text: `${updated.name} is now ${updated.status === "active" ? "on" : "off"}.` });
    } catch {
      setMessage({ text: "Could not update the business. Please try again.", error: true });
    } finally {
      setBusySlug(null);
    }
  }

  function clearTestBusinesses() {
    if (
      window.confirm(
        "Remove the businesses you registered while testing? Sunrise Hotel and River Grill stay."
      )
    ) {
      clearRegistered();
      window.location.reload();
    }
  }

  if (loading) return <p>Loading...</p>;
  if (error) return <p>Could not load the businesses. Please try again.</p>;

  const count = (f) => (f === "all" ? businesses.length : businesses.filter((b) => b.status === f).length);

  const q = search.trim().toLowerCase();
  const visible = businesses.filter(
    (b) =>
      (filter === "all" || b.status === filter) &&
      (!q || b.name.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q))
  );

  const publicUrl = (b) => `${window.location.origin}/b/${b.slug}`;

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
              {f === "all" ? "All" : f === "active" ? "Active" : "Switched off"}
              <span>{count(f)}</span>
            </button>
          ))}
        </div>

        <div className="filter-tabs">
          <input
            className="search-box"
            placeholder="Search name or address name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Link to="/super/register" className="btn btn-accent">+ Register business</Link>
        </div>
      </div>

      <section className="dash-card">
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Business</th>
                <th>Type</th>
                <th>Address</th>
                <th>Plan</th>
                <th>Renews</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan="7" className="empty-row">No businesses match.</td>
                </tr>
              ) : (
                visible.map((b) => (
                  <tr key={b.slug}>
                    <td><strong>{b.name}</strong></td>
                    <td>{TYPE_LABELS[b.type] || b.type}</td>
                    <td>/b/{b.slug}</td>
                    <td>{b.plan}</td>
                    <td>{formatDate(b.renewsOn)}</td>
                    <td>
                      <span className={`status-pill ${b.status === "active" ? "confirmed" : "declined"}`}>
                        {b.status === "active" ? "Active" : "Off"}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="act-btn" onClick={() => setSelected(b)}>View</button>
                        <button
                          className={`act-btn ${b.status === "active" ? "danger" : "confirm"}`}
                          disabled={busySlug === b.slug}
                          onClick={() => toggle(b)}
                        >
                          {b.status === "active" ? "Switch off" : "Switch on"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {SAMPLE_MODE && (
        <p style={{ marginTop: 16, fontSize: "0.82rem", color: "var(--muted)" }}>
          Sample mode: businesses you register are remembered in this browser.{" "}
          <button
            onClick={clearTestBusinesses}
            style={{
              background: "none",
              border: "none",
              color: "var(--accent)",
              cursor: "pointer",
              font: "inherit",
              textDecoration: "underline",
              padding: 0,
            }}
          >
            Clear test businesses
          </button>
        </p>
      )}

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h3>{selected.name}</h3>
                <span className={`status-pill ${selected.status === "active" ? "confirmed" : "declined"}`}>
                  {selected.status === "active" ? "Active" : "Off"}
                </span>
              </div>
              <button className="modal-close" onClick={() => setSelected(null)} aria-label="Close">
                ✕
              </button>
            </div>

            <div className="detail-line"><span>Type</span><span>{TYPE_LABELS[selected.type] || selected.type}</span></div>
            <div className="detail-line"><span>Public address</span><span>{publicUrl(selected)}</span></div>
            <div className="detail-line"><span>Plan</span><span>{selected.plan} (K{selected.price} a month)</span></div>
            <div className="detail-line"><span>Registered</span><span>{formatDate(selected.createdOn)}</span></div>
            <div className="detail-line"><span>Renews</span><span>{formatDate(selected.renewsOn)}</span></div>
            <div className="detail-line"><span>Contact person</span><span>{selected.contactPerson || "-"}</span></div>
            <div className="detail-line"><span>Phone</span><span>{selected.contact?.phone || "-"}</span></div>
            <div className="detail-line"><span>Email</span><span>{selected.contact?.email || "-"}</span></div>
            <div className="detail-line"><span>Features</span><span>{selected.modules.join(", ")}</span></div>

            <div className="detail-notes">
              The platform owners see summary information only. A business's guest details stay
              inside that business's own dashboard.
            </div>

            <div className="modal-actions">
              <a
                className="act-btn"
                href={`/b/${selected.slug}`}
                target="_blank"
                rel="noreferrer"
              >
                Open its public page
              </a>
              <button
                className={`act-btn ${selected.status === "active" ? "danger" : "confirm"}`}
                disabled={busySlug === selected.slug}
                onClick={() => toggle(selected)}
              >
                {selected.status === "active" ? "Switch off" : "Switch on"}
              </button>
              <button className="act-btn" onClick={() => setSelected(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}