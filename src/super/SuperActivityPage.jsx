import { useEffect, useState } from "react";
import { getPlatformActivity } from "../services/superApi";
import "../styles/dashboard.css";
import "../styles/bookings.css";

export default function SuperActivityPage() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    getPlatformActivity().then(setItems).catch(() => setError(true));
  }, []);

  if (error) return <p>Could not load the activity. Please try again.</p>;
  if (!items) return <p>Loading...</p>;

  const q = search.trim().toLowerCase();
  const visible = items.filter((a) => !q || a.text.toLowerCase().includes(q));

  return (
    <>
      <div className="page-tools">
        <p style={{ color: "var(--muted)", fontSize: "0.92rem" }}>
          {items.length} recorded owner actions. Once the backend is connected, each entry also
          shows the exact date and time.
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