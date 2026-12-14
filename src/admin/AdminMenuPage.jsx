import { useEffect, useState } from "react";
import { getAdminMenu, saveMenuItem, setMenuAvailability } from "../services/adminApi";
import { getHotel } from "../services/api";
import "../styles/booking.css";
import "../styles/dashboard.css";
import "../styles/bookings.css";
import "../styles/adminrooms.css";

const EMPTY = {
  id: null,
  name: "",
  description: "",
  price: "",
  category: "",
  available: true,
};

export default function AdminMenuPage() {
  const [items, setItems] = useState([]);
  const [hotel, setHotel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    Promise.all([getAdminMenu(), getHotel()])
      .then(([m, h]) => {
        setItems(m);
        setHotel(h);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  function validate() {
    const e = {};
    if (!editing.name.trim()) e.name = "Please enter the dish name.";
    if (!editing.category.trim()) e.category = "Please enter a category.";
    if (!(Number(editing.price) > 0)) e.price = "Enter a price above 0.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave(ev) {
    ev.preventDefault();
    if (!validate()) return;

    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        ...editing,
        name: editing.name.trim(),
        description: editing.description.trim(),
        category: editing.category.trim(),
        price: Number(editing.price),
      };
      const saved = await saveMenuItem(payload);
      setItems((prev) =>
        payload.id ? prev.map((m) => (m.id === saved.id ? saved : m)) : [...prev, saved]
      );
      setMessage({ text: payload.id ? `${saved.name} was updated.` : `${saved.name} was added.` });
      setEditing(null);
    } catch {
      setMessage({ text: "Could not save the dish. Please try again.", error: true });
    } finally {
      setSaving(false);
    }
  }

  async function toggle(item) {
    setBusyId(item.id);
    setMessage(null);
    try {
      const updated = await setMenuAvailability(item.id, !item.available);
      setItems((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setMessage({
        text: `${updated.name} is now ${updated.available ? "available" : "sold out"}.`,
      });
    } catch {
      setMessage({ text: "Could not update the dish. Please try again.", error: true });
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <p>Loading...</p>;
  if (error || !hotel) return <p>Could not load the menu. Please try again.</p>;

  const money = (n) => `${hotel.currency}${Number(n).toLocaleString()}`;
  const categories = ["All", ...new Set(items.map((i) => i.category))];
  const count = (c) => (c === "All" ? items.length : items.filter((i) => i.category === c).length);

  const q = search.trim().toLowerCase();
  const visible = items.filter(
    (i) =>
      (category === "All" || i.category === category) &&
      (!q || i.name.toLowerCase().includes(q) || i.description.toLowerCase().includes(q))
  );

  return (
    <>
      {message && (
        <div className={`toast ${message.error ? "error" : ""}`}>{message.text}</div>
      )}

      <div className="rooms-head">
        <p>
          {items.length} dishes. Mark a dish sold out and guests cannot order it.
        </p>
        <button
          className="btn btn-accent"
          onClick={() => {
            setErrors({});
            setEditing({ ...EMPTY });
          }}
        >
          + Add dish
        </button>
      </div>

      <div className="page-tools">
        <div className="filter-tabs">
          {categories.map((c) => (
            <button
              key={c}
              className={`filter-tab ${category === c ? "active" : ""}`}
              onClick={() => setCategory(c)}
            >
              {c}
              <span>{count(c)}</span>
            </button>
          ))}
        </div>

        <input
          className="search-box"
          placeholder="Search dishes"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <section className="dash-card">
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Dish</th>
                <th>Category</th>
                <th>Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan="5" className="empty-row">No dishes match.</td>
                </tr>
              ) : (
                visible.map((i) => (
                  <tr key={i.id}>
                    <td style={{ whiteSpace: "normal", minWidth: 220 }}>
                      <strong>{i.name}</strong>
                      <div style={{ color: "var(--muted)", fontSize: "0.82rem" }}>{i.description}</div>
                    </td>
                    <td>{i.category}</td>
                    <td>{money(i.price)}</td>
                    <td>
                      <span className={`status-pill ${i.available ? "confirmed" : "declined"}`}>
                        {i.available ? "Available" : "Sold out"}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="act-btn"
                          onClick={() => {
                            setErrors({});
                            setEditing({ ...i });
                          }}
                        >
                          Edit
                        </button>
                        <button
                          className={`act-btn ${i.available ? "danger" : "confirm"}`}
                          disabled={busyId === i.id}
                          onClick={() => toggle(i)}
                        >
                          {i.available ? "Mark sold out" : "Mark available"}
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

      {editing && (
        <div className="modal-overlay" onClick={() => setEditing(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>{editing.id ? `Edit ${editing.name || "dish"}` : "Add dish"}</h3>
              <button className="modal-close" onClick={() => setEditing(null)} aria-label="Close">
                ✕
              </button>
            </div>

            <form className="room-form" onSubmit={handleSave} noValidate>
              <div className="form-field">
                <label htmlFor="mname">Dish name</label>
                <input
                  id="mname"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
                {errors.name && <p className="form-error">{errors.name}</p>}
              </div>

              <div className="form-field">
                <label htmlFor="mdesc">Description</label>
                <textarea
                  id="mdesc"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="mprice">Price ({hotel.currency})</label>
                  <input
                    id="mprice"
                    type="number"
                    min="1"
                    value={editing.price}
                    onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                  />
                  {errors.price && <p className="form-error">{errors.price}</p>}
                </div>

                <div className="form-field">
                  <label htmlFor="mcat">Category</label>
                  <input
                    id="mcat"
                    list="menu-categories"
                    value={editing.category}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  />
                  <datalist id="menu-categories">
                    {categories
                      .filter((c) => c !== "All")
                      .map((c) => (
                        <option key={c} value={c} />
                      ))}
                  </datalist>
                  {errors.category && <p className="form-error">{errors.category}</p>}
                </div>
              </div>

              <label className="check-line">
                <input
                  type="checkbox"
                  checked={editing.available}
                  onChange={(e) => setEditing({ ...editing, available: e.target.checked })}
                />
                Available to order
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