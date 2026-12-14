import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getServices } from "../services/api";
import "../styles/services.css";

const icons = {
  food: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 3v8" />
      <path d="M4 3v5a3 3 0 0 0 6 0V3" />
      <path d="M7 11v10" />
      <path d="M17 3c-2 2-3 4.5-3 7h3v11" />
    </svg>
  ),
  laundry: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <circle cx="12" cy="13" r="4" />
      <path d="M8 6.5h.01" />
      <path d="M11 6.5h.01" />
    </svg>
  ),
  transport: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 16V11l2-5h10l2 5v5" />
      <path d="M3 16h18" />
      <circle cx="7.5" cy="18" r="1.5" />
      <circle cx="16.5" cy="18" r="1.5" />
    </svg>
  ),
  housekeeping: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 21l7-7" />
      <path d="M14 4l6 6-4 4-6-6 4-4z" />
      <path d="M17 3v2M20 6h-2" />
    </svg>
  ),
};

export default function ServicesSection() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getServices()
      .then(setServices)
      .catch(() => setError("Could not load services. Please try again."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section id="services" className="services-section">
      <div className="container">
        <div className="section-title">
          <h2>Our Services</h2>
          <p>Everything you need, just a request away.</p>
        </div>

        {loading && <p>Loading services...</p>}
        {error && <p>{error}</p>}

        <div className="services-grid">
          {services.map((s) => (
            <div key={s.id} className="service-card">
              <div className="service-icon">{icons[s.icon]}</div>
              <h3>{s.name}</h3>
              <p>{s.description}</p>
              <span className="service-hours">{s.hours}</span>
              <Link
                to={s.link ? s.link : `/request/${s.id}`}
                className="btn btn-outline service-btn"
              >
                {s.link ? "View Menu" : "Request"}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}