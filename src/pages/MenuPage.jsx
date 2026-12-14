import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Footer from "../components/Footer";
import PrivacyNote from "../components/PrivacyNote";
import { createFoodOrder, getHotel, getMenu } from "../services/api";
import { getRoomNumber } from "../utils/room";
import "../styles/details.css";
import "../styles/booking.css";
import "../styles/menu.css";
import "../styles/policy.css";

export default function MenuPage() {
  const [hotel, setHotel] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState({}); // { dishId: quantity }

  const [form, setForm] = useState({
    guestName: "",
    roomNumber: getRoomNumber(),
    notes: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    Promise.all([getHotel(), getMenu()])
      .then(([h, m]) => {
        setHotel(h);
        setItems(m);
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function addItem(id) {
    setCart((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  }

  function removeItem(id) {
    setCart((prev) => {
      const next = { ...prev };
      const qty = (next[id] || 0) - 1;
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });
  }

  const spot = hotel?.spotLabel || "Room";

  function validate() {
    const e = {};
    if (!form.guestName.trim()) e.guestName = "Please enter your name.";
    if (!form.roomNumber.trim()) e.roomNumber = `Please enter your ${spot.toLowerCase()} number.`;
    if (Object.keys(cart).length === 0) e.cart = "Please add at least one dish.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setSubmitError("");
    try {
      const data = await createFoodOrder({
        guestName: form.guestName.trim(),
        roomNumber: form.roomNumber.trim(),
        spotLabel: spot,
        notes: form.notes.trim(),
        items: cartLines.map((l) => ({
          menuId: l.id,
          name: l.name,
          price: l.price,
          quantity: l.quantity,
        })),
        totalPrice: total,
      });
      setResult(data);
    } catch {
      setSubmitError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function startNewOrder() {
    setResult(null);
    setCart({});
    setForm((prev) => ({ ...prev, notes: "" }));
  }

  if (loading) return <p style={{ padding: 40 }}>Loading...</p>;

  if (loadError || !hotel) {
    return (
      <div className="container" style={{ padding: 40 }}>
        <p>Could not load the menu. Please try again.</p>
        <Link to="/" className="back-link">← Back to home</Link>
      </div>
    );
  }

  const isHotel = hotel.type === "hotel";

  const categories = ["All", ...new Set(items.map((i) => i.category))];
  const visible = category === "All" ? items : items.filter((i) => i.category === category);

  const cartLines = items
    .filter((i) => cart[i.id])
    .map((i) => ({ ...i, quantity: cart[i.id] }));
  const total = cartLines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const money = (n) => `${hotel.currency}${n.toLocaleString()}`;

  return (
    <div className="details-page">
      <div className="details-top">
        <div className="container navbar-inner">
          <Link to="/" className="navbar-logo">{hotel.name}</Link>
        </div>
      </div>

      <div className="container details-wrap">
        {result ? (
          <div className="booking-success">
            <div className="success-tick">✓</div>
            <h2>Order received</h2>
            <p>
              Thank you, {result.guestName}. Your order has been sent to{" "}
              {isHotel ? "the restaurant" : hotel.name} for {spot.toLowerCase()} {result.roomNumber}.
            </p>
            <div className="success-ref">{result.reference}</div>
            <p>
              Status: <span className="status-pill">Pending</span>
            </p>
            <p>
              {result.items.map((i) => `${i.quantity} x ${i.name}`).join(", ")}
            </p>
            <p>Total: {money(result.totalPrice)}</p>
            <p>We will confirm your order and any charges with you.</p>
            <button className="btn btn-accent" onClick={startNewOrder}>
              Order something else
            </button>{" "}
            <Link to="/" className="btn btn-outline">Back to home</Link>
          </div>
        ) : (
          <>
            <Link to="/" className="back-link">← Back to home</Link>

            <div className="menu-header">
              <h1>{isHotel ? "Restaurant Menu" : `${hotel.name} Menu`}</h1>
              <p>
                {isHotel
                  ? "Staying with us? Order food to your room."
                  : "Order from your table and we will bring it over."}
              </p>
            </div>

            <div className="menu-layout">
              <div>
                <div className="menu-tabs">
                  {categories.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`menu-tab ${category === c ? "active" : ""}`}
                      onClick={() => setCategory(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>

                <div className="menu-list">
                  {visible.map((item) => (
                    <div
                      key={item.id}
                      className={`menu-item ${item.available ? "" : "unavailable"}`}
                    >
                      <div>
                        <h3>{item.name}</h3>
                        <p>{item.description}</p>
                        <p className="menu-item-price">{money(item.price)}</p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-accent"
                        disabled={!item.available}
                        onClick={() => addItem(item.id)}
                      >
                        {item.available ? "Add" : "Unavailable"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <form className="order-panel" onSubmit={handleSubmit} noValidate>
                <h2>Your order</h2>

                {cartLines.length === 0 ? (
                  <p className="order-empty">No dishes added yet.</p>
                ) : (
                  cartLines.map((l) => (
                    <div key={l.id} className="order-line">
                      <span className="order-line-name">{l.name}</span>
                      <div className="qty-controls">
                        <button type="button" onClick={() => removeItem(l.id)}>−</button>
                        <span>{l.quantity}</span>
                        <button type="button" onClick={() => addItem(l.id)}>+</button>
                      </div>
                      <span>{money(l.price * l.quantity)}</span>
                    </div>
                  ))
                )}
                {errors.cart && <p className="form-error">{errors.cart}</p>}

                <div className="order-total">
                  <span>Total</span>
                  <span>{money(total)}</span>
                </div>

                <div className="form-field">
                  <label htmlFor="guestName">Your name</label>
                  <input
                    id="guestName"
                    value={form.guestName}
                    onChange={(e) => update("guestName", e.target.value)}
                  />
                  {errors.guestName && <p className="form-error">{errors.guestName}</p>}
                </div>

                <div className="form-field">
                  <label htmlFor="roomNumber">{spot} number</label>
                  <input
                    id="roomNumber"
                    value={form.roomNumber}
                    onChange={(e) => update("roomNumber", e.target.value)}
                  />
                  {errors.roomNumber && <p className="form-error">{errors.roomNumber}</p>}
                </div>

                <div className="form-field">
                  <label htmlFor="notes">Notes (allergies, preferences)</label>
                  <textarea
                    id="notes"
                    value={form.notes}
                    onChange={(e) => update("notes", e.target.value)}
                  />
                </div>

                {submitError && <p className="form-error">{submitError}</p>}

                <PrivacyNote hotelName={hotel.name} />

                <button type="submit" className="btn btn-accent" disabled={submitting}>
                  {submitting ? "Sending..." : "Send Order"}
                </button>
                <p className="order-note">
                  This is an order request. {isHotel ? "The restaurant" : hotel.name} will
                  confirm it, and any charges are settled as agreed.
                </p>
              </form>
            </div>
          </>
        )}
      </div>

      <Footer hotelName={hotel.name} />
    </div>
  );
}