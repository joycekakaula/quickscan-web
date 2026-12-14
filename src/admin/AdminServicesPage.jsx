import { useEffect, useState } from "react";
import { getAdminServices, saveService, setServiceActive } from "../services/adminApi";
import "../styles/booking.css";
import "../styles/dashboard.css";
import "../styles/bookings.css";
import "../styles/adminrooms.css";

const HOURS_OK = /^\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}$/;

export default function AdminServicesPage() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    getAdminServices()
      .then(setServices)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  function validate() {
    const e = {};
    if (!editing.name.trim()) e.name = "Please enter a name.";
    if (!editing.description.trim()) e.description = "Please enter a short description.";
    const h = editing.hours.trim();
    if (!/^24 hours$/i.test(h) && !HOURS_OK.test(h)) {
      e.hours = "Use a format like 7:00 - 17:00, or 24 hours.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave(ev) {
    ev.preventDefault();
    if (!validate()) return;

    setSaving(true);
    setMessage(null);
    try {
      const saved = await saveService({
        ...editing,
        name: editing.name.trim(),
        description: editing.description.trim(),
        hours: editing.hours.trim(),
      });
      setServices((prev) => prev.map((s) => (s.id === saved.id ? saved : s)));
      setMessage({ text: `${saved.name} was updated.` });
      setEditing(null);
    } catch {
      setMessage({ text: "Could not save the service. Please try again.", error: true });
    } finally {
      setSaving(false);
    }
  }

  async function toggle(service) {
    if (service.active && !window.confirm(`Hide ${service.name} from guests?`)) return;

    setBusyId(service.id);
    setMessage(null);
    try {
      const updated = await setServiceActive(service.id, !service.active);
      setServices((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setMessage({
        text: `${updated.name} is now ${updated.active ? "shown to" : "hidden from"} guests.`,
      });
    } catch {
      setMessage({ text: "Could not update the service. Please try again.", error: true });
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <p>Loading...</p>;
  if (error) return <p>Could not load services. Please try again.</p>;

  return (
    <>
      {message && (
        <div className={`toast ${message.error ? "error" : ""}`}>{message.text}</div>
      )}

      <div className="rooms-head">
        <p>
          Guests only see services that are switched on. Each service can be edited or hidden here.
        </p>
      </div>

      <section className="dash-card">
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Description</th>
                <th>Hours</th>
                <th>Type</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.name}</strong></td>
                  <td style={{ whiteSpace: "normal", minWidth: 220 }}>{s.description}</td>
                  <td>{s.hours}</td>
                  <td>{s.link ? "Opens the menu" : `Request form (${s.fields.length} questions)`}</td>
                  <td>
                    <span className={`status-pill ${s.active ? "confirmed" : "declined"}`}>
                      {s.active ? "On" : "Off"}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="act-btn"
                        onClick={() => {
                          setErrors({});
                          setEditing({ ...s });
                        }}
                      >
                        Edit
                      </button>
                      <button
                        className={`act-btn ${s.active ? "danger" : "confirm"}`}
                        disabled={busyId === s.id}
                        onClick={() => toggle(s)}
                      >
                        {s.active ? "Switch off" : "Switch on"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {editing && (
        <div className="modal-overlay" onClick={() => setEditing(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Edit {editing.name || "service"}</h3>
              <button className="modal-close" onClick={() => setEditing(null)} aria-label="Close">
                ✕
              </button>
            </div>

            <form className="room-form" onSubmit={handleSave} noValidate>
              <div className="form-field">
                <label htmlFor="sname">Service name</label>
                <input
                  id="sname"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
                {errors.name && <p className="form-error">{errors.name}</p>}
              </div>

              <div className="form-field">
                <label htmlFor="sdesc">Description</label>
                <textarea
                  id="sdesc"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                />
                {errors.description && <p className="form-error">{errors.description}</p>}
              </div>

              <div className="form-field">
                <label htmlFor="shours">Opening hours</label>
                <input
                  id="shours"
                  value={editing.hours}
                  onChange={(e) => setEditing({ ...editing, hours: e.target.value })}
                />
                <p className="field-hint">Examples: 7:00 - 17:00, or 24 hours. Guests cannot send requests outside these hours.</p>
                {errors.hours && <p className="form-error">{errors.hours}</p>}
              </div>

              <label className="check-line">
                <input
                  type="checkbox"
                  checked={editing.active}
                  onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                />
                Show this service to guests
              </label>

              <div className="modal-actions">
                <button type="submit" className="btn btn-accent" disabled={saving}>
                  {saving ? "Saving..." : "Save"}
                </button>
                <button type="button" className="act-btn" onClick={() => setEditing(null)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}