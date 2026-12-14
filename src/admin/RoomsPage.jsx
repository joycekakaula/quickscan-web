import { useEffect, useState } from "react";
import { getAdminRooms, saveRoom, setRoomAvailability } from "../services/adminApi";
import { getHotel } from "../services/api";
import "../styles/booking.css";
import "../styles/dashboard.css";
import "../styles/bookings.css";
import "../styles/adminrooms.css";

const EMPTY = {
  id: null,
  name: "",
  description: "",
  pricePerNight: "",
  maxGuests: 2,
  amenities: "",
  image: "",
  available: true,
};

export default function RoomsPage() {
  const [rooms, setRooms] = useState([]);
  const [hotel, setHotel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [editing, setEditing] = useState(null); // form values, or null
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    Promise.all([getAdminRooms(), getHotel()])
      .then(([r, h]) => {
        setRooms(r);
        setHotel(h);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  function openAdd() {
    setErrors({});
    setEditing({ ...EMPTY });
  }

  function openEdit(room) {
    setErrors({});
    setEditing({ ...room, amenities: room.amenities.join(", ") });
  }

  function setField(field, value) {
    setEditing((prev) => ({ ...prev, [field]: value }));
  }

  function validate() {
    const e = {};
    if (!editing.name.trim()) e.name = "Please enter a room name.";
    if (!editing.description.trim()) e.description = "Please enter a short description.";
    if (!(Number(editing.pricePerNight) > 0)) e.pricePerNight = "Enter a price above 0.";
    if (!(Number(editing.maxGuests) >= 1)) e.maxGuests = "At least 1 guest.";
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
        pricePerNight: Number(editing.pricePerNight),
        maxGuests: Number(editing.maxGuests),
        amenities: editing.amenities
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean),
        image: editing.image.trim(),
      };
      const saved = await saveRoom(payload);

      setRooms((prev) =>
        payload.id
          ? prev.map((r) => (r.id === saved.id ? saved : r))
          : [...prev, saved]
      );
      setMessage({ text: payload.id ? `${saved.name} was updated.` : `${saved.name} was added.` });
      setEditing(null);
    } catch {
      setMessage({ text: "Could not save the room. Please try again.", error: true });
    } finally {
      setSaving(false);
    }
  }

  async function toggle(room) {
    if (room.available && !window.confirm(`Stop guests from booking ${room.name}?`)) return;

    setBusyId(room.id);
    setMessage(null);
    try {
      const updated = await setRoomAvailability(room.id, !room.available);
      setRooms((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setMessage({
        text: `${updated.name} is now ${updated.available ? "available" : "unavailable"} to guests.`,
      });
    } catch {
      setMessage({ text: "Could not update the room. Please try again.", error: true });
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <p>Loading...</p>;
  if (error || !hotel) return <p>Could not load rooms. Please try again.</p>;

  const money = (n) => `${hotel.currency}${Number(n).toLocaleString()}`;

  return (
    <>
      {message && (
        <div className={`toast ${message.error ? "error" : ""}`}>{message.text}</div>
      )}

      <div className="rooms-head">
        <p>
          {rooms.length} room types. Switch a room off to stop guests booking it.
        </p>
        <button className="btn btn-accent" onClick={openAdd}>+ Add room type</button>
      </div>

      <div className="arooms-grid">
        {rooms.map((r) => (
          <article key={r.id} className={`aroom-card ${r.available ? "" : "off"}`}>
            <div
              className="aroom-image"
              style={r.image ? { backgroundImage: `url(${r.image})` } : undefined}
            >
              <span className={`aroom-badge ${r.available ? "on" : "off"}`}>
                {r.available ? "Available" : "Unavailable"}
              </span>
            </div>

            <div className="aroom-body">
              <h3>{r.name}</h3>
              <p className="aroom-desc">{r.description}</p>

              <div className="aroom-meta">
                <div className="aroom-price">
                  {money(r.pricePerNight)} <span>/ night</span>
                </div>
                <div className="aroom-guests">Up to {r.maxGuests} guests</div>
              </div>

              <div className="aroom-amenities">
                {r.amenities.map((a) => (
                  <span key={a}>{a}</span>
                ))}
              </div>

              <div className="aroom-actions">
                <button className="act-btn" onClick={() => openEdit(r)}>Edit</button>
                <button
                  className={`act-btn ${r.available ? "danger" : "confirm"}`}
                  disabled={busyId === r.id}
                  onClick={() => toggle(r)}
                >
                  {r.available ? "Switch off" : "Switch on"}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {editing && (
        <div className="modal-overlay" onClick={() => setEditing(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>{editing.id ? `Edit ${editing.name || "room"}` : "Add room type"}</h3>
              <button className="modal-close" onClick={() => setEditing(null)} aria-label="Close">
                ✕
              </button>
            </div>

            <form className="room-form" onSubmit={handleSave} noValidate>
              <div className="form-field">
                <label htmlFor="rname">Room name</label>
                <input
                  id="rname"
                  value={editing.name}
                  onChange={(e) => setField("name", e.target.value)}
                />
                {errors.name && <p className="form-error">{errors.name}</p>}
              </div>

              <div className="form-field">
                <label htmlFor="rdesc">Description</label>
                <textarea
                  id="rdesc"
                  value={editing.description}
                  onChange={(e) => setField("description", e.target.value)}
                />
                {errors.description && <p className="form-error">{errors.description}</p>}
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="rprice">Price per night ({hotel.currency})</label>
                  <input
                    id="rprice"
                    type="number"
                    min="1"
                    value={editing.pricePerNight}
                    onChange={(e) => setField("pricePerNight", e.target.value)}
                  />
                  {errors.pricePerNight && <p className="form-error">{errors.pricePerNight}</p>}
                </div>

                <div className="form-field">
                  <label htmlFor="rguests">Maximum guests</label>
                  <input
                    id="rguests"
                    type="number"
                    min="1"
                    value={editing.maxGuests}
                    onChange={(e) => setField("maxGuests", e.target.value)}
                  />
                  {errors.maxGuests && <p className="form-error">{errors.maxGuests}</p>}
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="ramen">Amenities</label>
                <input
                  id="ramen"
                  value={editing.amenities}
                  onChange={(e) => setField("amenities", e.target.value)}
                />
                <p className="field-hint">Separate with commas, for example: Wi-Fi, TV, Air conditioning</p>
              </div>

              <div className="form-field">
                <label htmlFor="rimage">Photo path</label>
                <input
                  id="rimage"
                  value={editing.image}
                  onChange={(e) => setField("image", e.target.value)}
                />
                <p className="field-hint">For example: /images/standard.jpg. Photo upload comes with the backend.</p>
              </div>

              <label className="check-line">
                <input
                  type="checkbox"
                  checked={editing.available}
                  onChange={(e) => setField("available", e.target.checked)}
                />
                Available for guests to book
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