import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Footer from "../components/Footer";
import PrivacyNote from "../components/PrivacyNote";
import { createServiceRequest, getHotel, getService } from "../services/api";
import { isOpenNow } from "../utils/hours";
import { getRoomNumber } from "../utils/room";
import "../styles/details.css";
import "../styles/booking.css";
import "../styles/policy.css";

export default function ServiceRequestPage() {
  const { id } = useParams();

  const [hotel, setHotel] = useState(null);
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);

  const [guestName, setGuestName] = useState("");
  const [roomNumber, setRoomNumber] = useState(getRoomNumber());
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    Promise.all([getHotel(), getService(id)])
      .then(([h, s]) => {
        setHotel(h);
        setService(s);
      })
      .finally(() => setLoading(false));
  }, [id]);

  function setValue(fieldId, value) {
    setValues((prev) => ({ ...prev, [fieldId]: value }));
  }

  function validate() {
    const e = {};
    if (!guestName.trim()) e.guestName = "Please enter your name.";
    if (!roomNumber.trim()) e.roomNumber = "Please enter your room number.";
    service.fields.forEach((f) => {
      if (f.required && !String(values[f.id] ?? "").trim()) {
        e[f.id] = "This field is required.";
      }
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isOpenNow(service.hours)) return;
    if (!validate()) return;

    setSubmitting(true);
    setSubmitError("");
    try {
      const data = await createServiceRequest({
        serviceId: service.id,
        serviceName: service.name,
        guestName: guestName.trim(),
        roomNumber: roomNumber.trim(),
        details: values,
      });
      setResult(data);
    } catch {
      setSubmitError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function renderField(f) {
    const common = {
      id: f.id,
      value: values[f.id] ?? "",
      onChange: (e) => setValue(f.id, e.target.value),
    };

    if (f.type === "select") {
      return (
        <select {...common}>
          <option value="">Select...</option>
          {f.options.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      );
    }
    if (f.type === "textarea") return <textarea {...common} />;
    if (f.type === "number") return <input type="number" min="1" {...common} />;
    return <input type={f.type} {...common} />;
  }

  if (loading) return <p style={{ padding: 40 }}>Loading...</p>;

  if (!service || !hotel) {
    return (
      <div className="container" style={{ padding: 40 }}>
        <p>Service not found.</p>
        <Link to="/" className="back-link">← Back to home</Link>
      </div>
    );
  }

  const open = isOpenNow(service.hours);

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
            <p>
              Thank you, {result.guestName}. Your {result.serviceName.toLowerCase()} request
              for room {result.roomNumber} has been sent to our team.
            </p>
            <div className="success-ref">{result.reference}</div>
            <p>
              Status: <span className="status-pill">Pending</span>
            </p>
            {service.fields
              .filter((f) => result.details[f.id])
              .map((f) => (
                <p key={f.id}>
                  {f.label.replace(" (optional)", "")}: {result.details[f.id]}
                </p>
              ))}
            <p>Our team will confirm your request and any charges.</p>
            <Link to="/" className="btn btn-accent">Back to home</Link>
          </div>
        ) : (
          <>
            <Link to="/" className="back-link">← Back to home</Link>

            <div className="booking-grid">
              <form className="booking-form" onSubmit={handleSubmit} noValidate>
                <h2>Request: {service.name}</h2>

                {!open && (
                  <p
                    style={{
                      background: "#fff4d6",
                      color: "#8a6100",
                      padding: "12px 14px",
                      borderRadius: "12px",
                      marginBottom: "18px",
                      fontSize: "0.92rem",
                    }}
                  >
                    This service is closed right now. It is available {service.hours}.
                    Please try again during those hours, or contact reception.
                  </p>
                )}

                <div className="form-row">
                  <div className="form-field">
                    <label htmlFor="guestName">Your name</label>
                    <input
                      id="guestName"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                    />
                    {errors.guestName && <p className="form-error">{errors.guestName}</p>}
                  </div>

                  <div className="form-field">
                    <label htmlFor="roomNumber">Room number</label>
                    <input
                      id="roomNumber"
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                    />
                    {errors.roomNumber && <p className="form-error">{errors.roomNumber}</p>}
                  </div>
                </div>

                {service.fields.map((f) => (
                  <div key={f.id} className="form-field">
                    <label htmlFor={f.id}>{f.label}</label>
                    {renderField(f)}
                    {errors[f.id] && <p className="form-error">{errors[f.id]}</p>}
                  </div>
                ))}

                {submitError && <p className="form-error">{submitError}</p>}

                <PrivacyNote hotelName={hotel.name} />

                <button
                  type="submit"
                  className="btn btn-accent"
                  disabled={submitting || !open}
                >
                  {submitting ? "Sending..." : open ? "Send Request" : "Currently closed"}
                </button>
              </form>

              <aside className="booking-summary">
                <h3>{service.name}</h3>
                <p className="summary-room">{service.description}</p>

                <div className="summary-line">
                  <span>Available</span>
                  <span>{service.hours}</span>
                </div>

                <p className="summary-note">
                  This is a request for in-house guests. Our team will confirm it
                  and let you know about any charges.
                </p>
              </aside>
            </div>
          </>
        )}
      </div>

      <Footer hotelName={hotel.name} />
    </div>
  );
}