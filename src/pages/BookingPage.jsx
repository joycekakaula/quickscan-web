import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Footer from "../components/Footer";
import PrivacyNote from "../components/PrivacyNote";
import { createBookingRequest, getHotel, getRoom } from "../services/api";
import { getPricing, priceBreakdown } from "../utils/pricing";
import "../styles/details.css";
import "../styles/booking.css";
import "../styles/policy.css";

function isoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split("T")[0];
}

function countNights(checkIn, checkOut) {
  const ms = new Date(checkOut) - new Date(checkIn);
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

export default function BookingPage() {
  const { id } = useParams();

  const [hotel, setHotel] = useState(null);
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    checkIn: isoDate(0),
    checkOut: isoDate(1),
    guests: 1,
    notes: "",
    marketingConsent: false,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    Promise.all([getHotel(), getRoom(id)])
      .then(([h, r]) => {
        setHotel(h);
        setRoom(r);
      })
      .finally(() => setLoading(false));
  }, [id]);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function validate() {
    const e = {};
    if (!form.fullName.trim()) e.fullName = "Please enter your full name.";
    if (!form.phone.trim()) e.phone = "Please enter your phone number.";
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) {
      e.email = "That email address does not look right.";
    }
    if (countNights(form.checkIn, form.checkOut) < 1) {
      e.checkOut = "Check-out must be after check-in.";
    }
    if (room && Number(form.guests) > room.maxGuests) {
      e.guests = `This room holds up to ${room.maxGuests} guests.`;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setSubmitError("");
    try {
      const nights = countNights(form.checkIn, form.checkOut);
      const bd = priceBreakdown(room.pricePerNight, nights, getPricing(hotel));

      const data = await createBookingRequest({
        roomId: room.id,
        guestName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        checkIn: form.checkIn,
        checkOut: form.checkOut,
        guests: Number(form.guests),
        notes: form.notes.trim(),
        nights,
        subtotal: bd.subtotal,
        taxAmount: bd.tax,
        serviceFee: bd.serviceFee,
        deposit: bd.deposit,
        totalPrice: bd.total,
        marketingConsent: form.marketingConsent,
      });
      setResult(data);
    } catch {
      setSubmitError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p style={{ padding: 40 }}>Loading...</p>;

  if (!room) {
    return (
      <div className="container" style={{ padding: 40 }}>
        <p>Room not found.</p>
        <Link to="/" className="back-link">← Back to home</Link>
      </div>
    );
  }

  const nights = countNights(form.checkIn, form.checkOut);
  const pricing = getPricing(hotel);
  const bd = nights > 0 ? priceBreakdown(room.pricePerNight, nights, pricing) : null;
  const money = (n) =>
    `${hotel.currency}${Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  const policies = hotel.policies;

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
            <h2>Request received</h2>
            <p>Thank you, {result.guestName}. Your booking request has been sent to {hotel.name}.</p>
            <div className="success-ref">{result.reference}</div>
            <p>
              Status: <span className="status-pill">Pending confirmation</span>
            </p>
            <p>
              {room.name}, {result.checkIn} to {result.checkOut} ({result.nights} night
              {result.nights > 1 ? "s" : ""}), total {money(result.totalPrice)}.
            </p>
            {result.deposit > 0 && (
              <p>A deposit of {money(result.deposit)} is due once the property confirms your request.</p>
            )}
            <p>The property will contact you on {result.phone} to confirm. Please keep your reference number.</p>
            <Link to="/" className="btn btn-accent">Back to home</Link>
          </div>
        ) : (
          <>
            <Link to={`/rooms/${room.id}`} className="back-link">← Back to room</Link>

            <div className="booking-grid">
              <form className="booking-form" onSubmit={handleSubmit} noValidate>
                <h2>Request to book</h2>

                <div className="form-field">
                  <label htmlFor="fullName">Full name</label>
                  <input
                    id="fullName"
                    value={form.fullName}
                    onChange={(e) => update("fullName", e.target.value)}
                  />
                  {errors.fullName && <p className="form-error">{errors.fullName}</p>}
                </div>

                <div className="form-row">
                  <div className="form-field">
                    <label htmlFor="phone">Phone number</label>
                    <input
                      id="phone"
                      type="tel"
                      value={form.phone}
                      onChange={(e) => update("phone", e.target.value)}
                    />
                    {errors.phone && <p className="form-error">{errors.phone}</p>}
                  </div>

                  <div className="form-field">
                    <label htmlFor="email">Email (optional)</label>
                    <input
                      id="email"
                      type="email"
                      value={form.email}
                      onChange={(e) => update("email", e.target.value)}
                    />
                    {errors.email && <p className="form-error">{errors.email}</p>}
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-field">
                    <label htmlFor="checkIn">Check In</label>
                    <input
                      id="checkIn"
                      type="date"
                      min={isoDate(0)}
                      value={form.checkIn}
                      onChange={(e) => update("checkIn", e.target.value)}
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="checkOut">Check Out</label>
                    <input
                      id="checkOut"
                      type="date"
                      min={form.checkIn}
                      value={form.checkOut}
                      onChange={(e) => update("checkOut", e.target.value)}
                    />
                    {errors.checkOut && <p className="form-error">{errors.checkOut}</p>}
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="guests">Guests</label>
                  <select
                    id="guests"
                    value={form.guests}
                    onChange={(e) => update("guests", e.target.value)}
                  >
                    {Array.from({ length: room.maxGuests }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} Guest{n > 1 ? "s" : ""}
                      </option>
                    ))}
                  </select>
                  {errors.guests && <p className="form-error">{errors.guests}</p>}
                </div>

                <div className="form-field">
                  <label htmlFor="notes">Special requests (optional)</label>
                  <textarea
                    id="notes"
                    value={form.notes}
                    onChange={(e) => update("notes", e.target.value)}
                  />
                </div>

                <label
                  style={{
                    display: "flex",
                    gap: 10,
                    alignItems: "flex-start",
                    margin: "4px 0 14px",
                    fontSize: "0.88rem",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={form.marketingConsent}
                    onChange={(e) => update("marketingConsent", e.target.checked)}
                    style={{ width: 18, height: 18, marginTop: 2, flexShrink: 0 }}
                  />
                  <span>
                    I would like to receive offers and news from {hotel.name}. This is optional, and
                    you can say no at any time.
                  </span>
                </label>

                {submitError && <p className="form-error">{submitError}</p>}

                <PrivacyNote hotelName={hotel.name} />

                <button type="submit" className="btn btn-accent" disabled={submitting}>
                  {submitting ? "Sending..." : "Send Booking Request"}
                </button>
              </form>

              <aside className="booking-summary">
                <h3>Your stay</h3>
                <p className="summary-room">{room.name}</p>

                <div className="summary-line">
                  <span>Rate</span>
                  <span>{money(room.pricePerNight)} / night</span>
                </div>
                <div className="summary-line">
                  <span>Nights</span>
                  <span>{nights > 0 ? nights : "-"}</span>
                </div>
                <div className="summary-line">
                  <span>Guests</span>
                  <span>{form.guests}</span>
                </div>

                {bd && (
                  <>
                    <div className="summary-line">
                      <span>Subtotal</span>
                      <span>{money(bd.subtotal)}</span>
                    </div>

                    {!bd.taxIncluded && bd.tax > 0 && (
                      <div className="summary-line">
                        <span>{pricing.taxName} ({pricing.taxRate}%)</span>
                        <span>{money(bd.tax)}</span>
                      </div>
                    )}

                    {bd.serviceFee > 0 && (
                      <div className="summary-line">
                        <span>Service fee ({pricing.serviceFeePercent}%)</span>
                        <span>{money(bd.serviceFee)}</span>
                      </div>
                    )}

                    {bd.taxIncluded && bd.tax > 0 && (
                      <div className="summary-line">
                        <span>Includes {pricing.taxName} ({pricing.taxRate}%)</span>
                        <span>{money(bd.tax)}</span>
                      </div>
                    )}
                  </>
                )}

                <div className="summary-total">
                  <span>Total</span>
                  <span>{money(bd ? bd.total : 0)}</span>
                </div>

                {bd && bd.deposit > 0 && (
                  <p className="summary-note">
                    Deposit due when the property confirms your request: {money(bd.deposit)}. The
                    remaining {money(bd.balance)} is paid as agreed with the property.
                  </p>
                )}

                <p className="summary-note">
                  This is a request, not a confirmed booking. The property will confirm
                  availability with you.
                </p>

                {policies && (
                  <div className="policy-box">
                    <h4>Booking terms</h4>
                    <p>{policies.checkIn}</p>
                    <p>{policies.payment}</p>
                    <p>{policies.cancellation}</p>
                  </div>
                )}
              </aside>
            </div>
          </>
        )}
      </div>

      <Footer hotelName={hotel.name} />
    </div>
  );
}