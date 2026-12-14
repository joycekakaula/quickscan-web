import { useEffect, useState } from "react";
import { getActivity } from "../services/adminSettingsApi";
import "../styles/dashboard.css";
import "../styles/bookings.css";

export default function ActivityLogPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    getActivity()
      .then(setItems)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading...</p>;
  if (error) return <p>Could not load the activity log. Please try again.</p>;

  const q = search.trim().toLowerCase();
  const visible = items.filter((a) => !q || a.text.toLowerCase().includes(q));

  return (
    <>
      <div className="page-tools">
        <p style={{ color: "var(--muted)", fontSize: "0.92rem" }}>
          {items.length} recorded actions. Once the backend is connected, each entry will also
          show the exact date, time and staff member.
        </p>

        <input
          className="search-box"
          placeholder="Search the log"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <section className="dash-card">
        {visible.length === 0 ? (
          <p className="empty-row">Nothing matches your search.</p>
        ) : (
          <ul className="activity-list">
            {visible.map((a) => (
              <li key={a.id}>
                <span className={`activity-dot ${a.tone}`} />
                <span className="activity-text">{a.text}</span>
                <span className="activity-time">{a.time}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}