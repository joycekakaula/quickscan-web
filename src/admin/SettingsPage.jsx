import { useEffect, useState } from "react";
import { getSettings, saveSettings } from "../services/adminSettingsApi";
import { getHotel } from "../services/api";
import "../styles/booking.css";
import "../styles/dashboard.css";
import "../styles/bookings.css";
import "../styles/adminrooms.css";

export default function SettingsPage() {
  const [form, setForm] = useState(null);
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    Promise.all([getSettings(), getHotel()])
      .then(([s, b]) => {
        setForm(s);
        setBusiness(b);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  function setTop(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function setNested(group, field, value) {
    setForm((prev) => ({ ...prev, [group]: { ...prev[group], [field]: value } }));
  }

  const hasRooms = business ? business.modules.includes("rooms") : false;

  function percentOk(value) {
    const n = Number(value);
    return value !== "" && !Number.isNaN(n) && n >= 0 && n <= 100;
  }

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = "Please enter the business name.";
    if (!form.contact.phone.trim()) e.phone = "Please enter a phone number.";
    if (form.contact.email && !/^\S+@\S+\.\S+$/.test(form.contact.email.trim())) {
      e.email = "That email address does not look right.";
    }
    if (form.contact.whatsapp && !/^\d{9,15}$/.test(form.contact.whatsapp.trim())) {
      e.whatsapp = "Digits only, with the country code, for example 260977000000.";
    }

    if (hasRooms) {
      if (!percentOk(form.pricing.taxRate)) e.taxRate = "Enter a number from 0 to 100.";
      if (!percentOk(form.pricing.serviceFeePercent)) e.serviceFeePercent = "Enter a number from 0 to 100.";
      if (!percentOk(form.pricing.depositPercent)) e.depositPercent = "Enter a number from 0 to 100.";
      if (Number(form.pricing.taxRate) > 0 && !String(form.pricing.taxName).trim()) {
        e.taxName = "Please name the tax, for example VAT.";
      }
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
      const saved = await saveSettings({
        name: form.name.trim(),
        tagline: form.tagline.trim(),
        contact: {
          phone: form.contact.phone.trim(),
          whatsapp: form.contact.whatsapp.trim(),
          email: form.contact.email.trim(),
          address: form.contact.address.trim(),
          reception: form.contact.reception.trim(),
        },
        policies: {
          checkIn: (form.policies.checkIn || "").trim(),
          payment: (form.policies.payment || "").trim(),
          cancellation: (form.policies.cancellation || "").trim(),
        },
        pricing: {
          taxName: String(form.pricing.taxName).trim(),
          taxRate: Number(form.pricing.taxRate),
          taxIncluded: !!form.pricing.taxIncluded,
          serviceFeePercent: Number(form.pricing.serviceFeePercent),
          depositPercent: Number(form.pricing.depositPercent),
        },
      });
      setForm(saved);
      setMessage({ text: "Settings saved. Guests will see the changes on the website." });
    } catch {
      setMessage({ text: "Could not save the settings. Please try again.", error: true });
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p>Loading...</p>;
  if (error || !form || !business) return <p>Could not load the settings. Please try again.</p>;

  const isRestaurant = business.type === "restaurant";

  return (
    <form className="room-form" onSubmit={handleSave} noValidate style={{ maxWidth: 820 }}>
      {message && (
        <div className={`toast ${message.error ? "error" : ""}`}>{message.text}</div>
      )}

      <section className="dash-card" style={{ marginBottom: 20 }}>
        <h3>Business details</h3>

        <div className="form-field">
          <label htmlFor="hname">Business name</label>
          <input id="hname" value={form.name} onChange={(e) => setTop("name", e.target.value)} />
          {errors.name && <p className="form-error">{errors.name}</p>}
        </div>

        <div className="form-field">
          <label htmlFor="htag">Tagline</label>
          <input id="htag" value={form.tagline} onChange={(e) => setTop("tagline", e.target.value)} />
          <p className="field-hint">Shown under the business name on the home page.</p>
        </div>
      </section>

      <section className="dash-card" style={{ marginBottom: 20 }}>
        <h3>Contact details</h3>

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="cphone">Phone</label>
            <input
              id="cphone"
              value={form.contact.phone}
              onChange={(e) => setNested("contact", "phone", e.target.value)}
            />
            {errors.phone && <p className="form-error">{errors.phone}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="cwa">WhatsApp number</label>
            <input
              id="cwa"
              value={form.contact.whatsapp}
              onChange={(e) => setNested("contact", "whatsapp", e.target.value)}
            />
            <p className="field-hint">Digits only, with the country code (Zambia is 260).</p>
            {errors.whatsapp && <p className="form-error">{errors.whatsapp}</p>}
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="cemail">Email</label>
          <input
            id="cemail"
            value={form.contact.email}
            onChange={(e) => setNested("contact", "email", e.target.value)}
          />
          {errors.email && <p className="form-error">{errors.email}</p>}
        </div>

        <div className="form-field">
          <label htmlFor="caddr">Address</label>
          <input
            id="caddr"
            value={form.contact.address}
            onChange={(e) => setNested("contact", "address", e.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="crec">{isRestaurant ? "Opening hours" : "Reception hours"}</label>
          <input
            id="crec"
            value={form.contact.reception}
            onChange={(e) => setNested("contact", "reception", e.target.value)}
          />
        </div>
      </section>

      {hasRooms && (
        <section className="dash-card" style={{ marginBottom: 20 }}>
          <h3>Prices and fees</h3>
          <p className="field-hint" style={{ marginBottom: 14 }}>
            Guests see these on the booking page before they send a request. The tax shown here is an
            example. Please use the correct rates for your business.
          </p>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="ptname">Tax name</label>
              <input
                id="ptname"
                value={form.pricing.taxName}
                onChange={(e) => setNested("pricing", "taxName", e.target.value)}
              />
              {errors.taxName && <p className="form-error">{errors.taxName}</p>}
            </div>

            <div className="form-field">
              <label htmlFor="ptrate">Tax rate (%)</label>
              <input
                id="ptrate"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={form.pricing.taxRate}
                onChange={(e) => setNested("pricing", "taxRate", e.target.value)}
              />
              <p className="field-hint">Use 0 if you do not charge this tax.</p>
              {errors.taxRate && <p className="form-error">{errors.taxRate}</p>}
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="ptinc">How the tax is charged</label>
            <select
              id="ptinc"
              value={form.pricing.taxIncluded ? "included" : "added"}
              onChange={(e) => setNested("pricing", "taxIncluded", e.target.value === "included")}
            >
              <option value="included">Room prices already include this tax</option>
              <option value="added">Add this tax on top of the room price</option>
            </select>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="psfee">Service fee (%)</label>
              <input
                id="psfee"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={form.pricing.serviceFeePercent}
                onChange={(e) => setNested("pricing", "serviceFeePercent", e.target.value)}
              />
              {errors.serviceFeePercent && <p className="form-error">{errors.serviceFeePercent}</p>}
            </div>

            <div className="form-field">
              <label htmlFor="pdep">Deposit (%)</label>
              <input
                id="pdep"
                type="number"
                min="0"
                max="100"
                step="1"
                value={form.pricing.depositPercent}
                onChange={(e) => setNested("pricing", "depositPercent", e.target.value)}
              />
              <p className="field-hint">Due when you confirm a booking. Use 0 for no deposit.</p>
              {errors.depositPercent && <p className="form-error">{errors.depositPercent}</p>}
            </div>
          </div>
        </section>
      )}

      <section className="dash-card" style={{ marginBottom: 20 }}>
        <h3>{isRestaurant ? "Payment terms" : "Booking terms"}</h3>
        <p className="field-hint" style={{ marginBottom: 14 }}>
          {isRestaurant
            ? "Guests see this when they order."
            : "Guests see these on the booking page before they send a request."}
        </p>

        {!isRestaurant && (
          <div className="form-field">
            <label htmlFor="pin">Check-in and check-out</label>
            <input
              id="pin"
              value={form.policies.checkIn}
              onChange={(e) => setNested("policies", "checkIn", e.target.value)}
            />
          </div>
        )}

        <div className="form-field">
          <label htmlFor="ppay">Payment</label>
          <textarea
            id="ppay"
            value={form.policies.payment}
            onChange={(e) => setNested("policies", "payment", e.target.value)}
          />
        </div>

        {!isRestaurant && (
          <div className="form-field">
            <label htmlFor="pcan">Cancellation</label>
            <textarea
              id="pcan"
              value={form.policies.cancellation}
              onChange={(e) => setNested("policies", "cancellation", e.target.value)}
            />
          </div>
        )}
      </section>

      <button type="submit" className="btn btn-accent" disabled={saving}>
        {saving ? "Saving..." : "Save settings"}
      </button>
    </form>
  );
}