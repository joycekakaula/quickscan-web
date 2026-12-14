import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { registerBusiness } from "../services/superApi";
import { PLANS } from "../data/superData";
import "../styles/booking.css";
import "../styles/dashboard.css";
import "../styles/bookings.css";
import "../styles/adminrooms.css";

const TYPES = [
  { id: "hotel", label: "Hotel" },
  { id: "lodge", label: "Lodge" },
  { id: "restaurant", label: "Restaurant" },
];

const COLOURS = [
  { id: "blue", label: "Blue", accent: "#2563eb", accentDark: "#1d4ed8", accentSoft: "#eaf1ff" },
  { id: "green", label: "Green", accent: "#15803d", accentDark: "#166534", accentSoft: "#e3f6ea" },
  { id: "orange", label: "Orange", accent: "#ea580c", accentDark: "#c2410c", accentSoft: "#ffedd5" },
  { id: "purple", label: "Purple", accent: "#7c3aed", accentDark: "#6d28d9", accentSoft: "#ede9fe" },
  { id: "teal", label: "Teal", accent: "#0d9488", accentDark: "#0f766e", accentSoft: "#ccfbf1" },
];

const EMPTY = {
  name: "",
  type: "hotel",
  slug: "",
  plan: "Standard",
  colour: "blue",
  phone: "",
  email: "",
  address: "",
  managerName: "",
  managerEmail: "",
  password: "",
};

// "Lusaka Lodge" becomes "lusaka-lodge"
function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}

// A temporary password the manager is asked to change later
function makePassword() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const numbers = new Uint32Array(10);
  crypto.getRandomValues(numbers);
  return Array.from(numbers, (n) => chars[n % chars.length]).join("");
}

export default function SuperRegisterPage() {
  const [form, setForm] = useState({ ...EMPTY });
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState("");
  const qrBox = useRef(null);

  function setField(field, value) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "name" && !slugTouched) next.slug = slugify(value);
      return next;
    });
  }

  function validate() {
    const e = {};
    if (form.name.trim().length < 2) e.name = "Please enter the business name.";

    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(form.slug) || form.slug.length < 3) {
      e.slug = "Use at least 3 letters or numbers, with dashes between words, like lusaka-lodge.";
    }

    if (!form.phone.trim()) e.phone = "Please enter a phone number.";
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      e.email = "That email address does not look right.";
    }

    if (!form.managerName.trim()) e.managerName = "Please enter the manager's name.";
    if (!/^\S+@\S+\.\S+$/.test(form.managerEmail.trim())) {
      e.managerEmail = "Please enter the manager's email address.";
    }
    if (form.password.length < 8) e.password = "The password needs at least 8 characters.";

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    if (!validate()) return;

    setSaving(true);
    setSubmitError("");
    try {
      const colour = COLOURS.find((c) => c.id === form.colour) || COLOURS[0];
      const data = await registerBusiness({
        name: form.name.trim(),
        type: form.type,
        slug: form.slug,
        plan: form.plan,
        brand: {
          accent: colour.accent,
          accentDark: colour.accentDark,
          accentSoft: colour.accentSoft,
        },
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        managerName: form.managerName.trim(),
        managerEmail: form.managerEmail.trim(),
        password: form.password,
      });
      setResult(data);
    } catch (err) {
      if (err.message === "slug-taken") {
        setErrors({ slug: "That address name is already used by another business." });
      } else if (err.message === "email-taken") {
        setErrors({ managerEmail: "That email address already has an account." });
      } else {
        setSubmitError("Something went wrong. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  function copy(label, text) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(label);
        setTimeout(() => setCopied(""), 1500);
      })
      .catch(() => {});
  }

  function downloadQr() {
    const svg = qrBox.current.querySelector("svg");
    const xml = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([xml], { type: "image/svg+xml" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `qr-${result.business.slug}-welcome.svg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function registerAnother() {
    setForm({ ...EMPTY });
    setSlugTouched(false);
    setErrors({});
    setResult(null);
  }

  // ---------- After registering ----------
  if (result) {
    const b = result.business;
    const origin = window.location.origin;
    const publicUrl = `${origin}/b/${b.slug}`;
    const loginUrl = `${origin}/admin/login`;

    return (
      <section className="dash-card" style={{ maxWidth: 680 }}>
        <div className="success-tick" style={{ margin: "0 0 14px" }}>✓</div>
        <h2 style={{ color: "var(--navy)", marginBottom: 6 }}>{b.name} is registered</h2>
        <p style={{ color: "var(--muted)", marginBottom: 20 }}>
          Give the business its QR code and its manager's login details below.
        </p>

        <h3 style={{ fontSize: "1.05rem", marginBottom: 10 }}>1. Its public page and QR code</h3>
        <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "center", marginBottom: 24 }}>
          <div ref={qrBox} style={{ width: 160 }}>
            <QRCodeSVG value={publicUrl} size={160} level="M" marginSize={2} />
          </div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <p style={{ wordBreak: "break-all", fontSize: "0.9rem", marginBottom: 12 }}>{publicUrl}</p>
            <div className="row-actions" style={{ flexWrap: "wrap" }}>
              <a className="act-btn" href={`/b/${b.slug}`} target="_blank" rel="noreferrer">
                Open public page
              </a>
              <button className="act-btn" onClick={downloadQr}>Download QR code</button>
              <button className="act-btn" onClick={() => copy("link", publicUrl)}>
                {copied === "link" ? "Copied" : "Copy link"}
              </button>
            </div>
          </div>
        </div>

        <h3 style={{ fontSize: "1.05rem", marginBottom: 6 }}>2. The manager's login</h3>
        <div className="detail-line"><span>Sign in at</span><span>{loginUrl}</span></div>
        <div className="detail-line"><span>Email</span><span>{result.login.email}</span></div>
        <div className="detail-line">
          <span>Temporary password</span>
          <span>{result.login.password}</span>
        </div>
        <div className="row-actions" style={{ margin: "12px 0 20px" }}>
          <button className="act-btn" onClick={() => copy("password", result.login.password)}>
            {copied === "password" ? "Copied" : "Copy password"}
          </button>
        </div>

        <div className="detail-notes">
          This password is shown only now. Give it to the manager, and ask them to change it after
          signing in. They can then set up rooms, services and the menu, and print their own QR codes
          from their dashboard.
        </div>

        <div className="modal-actions">
          <Link to="/super/businesses" className="btn btn-accent">View all businesses</Link>
          <button className="act-btn" onClick={registerAnother}>Register another</button>
        </div>
      </section>
    );
  }

  // ---------- The form ----------
  const origin = window.location.origin;

  return (
    <form className="room-form" onSubmit={handleSubmit} noValidate style={{ maxWidth: 820 }}>
      <section className="dash-card" style={{ marginBottom: 20 }}>
        <h3>The business</h3>

        <div className="form-field">
          <label htmlFor="bname">Business name</label>
          <input id="bname" value={form.name} onChange={(e) => setField("name", e.target.value)} />
          {errors.name && <p className="form-error">{errors.name}</p>}
        </div>

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="btype">Type</label>
            <select id="btype" value={form.type} onChange={(e) => setField("type", e.target.value)}>
              {TYPES.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
            <p className="field-hint">
              {form.type === "restaurant"
                ? "A restaurant starts with a menu and table ordering."
                : "A hotel or lodge starts with rooms, services and a menu."}
            </p>
          </div>

          <div className="form-field">
            <label htmlFor="bplan">Plan</label>
            <select id="bplan" value={form.plan} onChange={(e) => setField("plan", e.target.value)}>
              {PLANS.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name} (K{p.price} a month)
                </option>
              ))}
            </select>
            <p className="field-hint">Sample prices.</p>
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="bslug">Address name</label>
          <input
            id="bslug"
            value={form.slug}
            onChange={(e) => {
              setSlugTouched(true);
              setField("slug", e.target.value.toLowerCase());
            }}
          />
          <p className="field-hint">
            The QR code will open: {origin}/b/{form.slug || "address-name"}
          </p>
          {errors.slug && <p className="form-error">{errors.slug}</p>}
        </div>

        <div className="form-field">
          <label>Brand colour</label>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {COLOURS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setField("colour", c.id)}
                aria-label={c.label}
                title={c.label}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: "50%",
                  background: c.accent,
                  cursor: "pointer",
                  border: form.colour === c.id ? "3px solid var(--navy)" : "3px solid transparent",
                  outline: "1px solid var(--border)",
                }}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="dash-card" style={{ marginBottom: 20 }}>
        <h3>Contact details</h3>

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="bphone">Phone</label>
            <input id="bphone" value={form.phone} onChange={(e) => setField("phone", e.target.value)} />
            {errors.phone && <p className="form-error">{errors.phone}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="bemail">Email (optional)</label>
            <input id="bemail" value={form.email} onChange={(e) => setField("email", e.target.value)} />
            {errors.email && <p className="form-error">{errors.email}</p>}
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="baddr">Address (optional)</label>
          <input id="baddr" value={form.address} onChange={(e) => setField("address", e.target.value)} />
        </div>
      </section>

      <section className="dash-card" style={{ marginBottom: 20 }}>
        <h3>First manager account</h3>
        <p className="field-hint" style={{ marginBottom: 14 }}>
          This person signs in to the business dashboard and sets everything up.
        </p>

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="mname">Manager's name</label>
            <input id="mname" value={form.managerName} onChange={(e) => setField("managerName", e.target.value)} />
            {errors.managerName && <p className="form-error">{errors.managerName}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="memail">Manager's email</label>
            <input id="memail" value={form.managerEmail} onChange={(e) => setField("managerEmail", e.target.value)} />
            {errors.managerEmail && <p className="form-error">{errors.managerEmail}</p>}
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="mpass">Temporary password</label>
          <div style={{ display: "flex", gap: 10 }}>
            <input
              id="mpass"
              value={form.password}
              onChange={(e) => setField("password", e.target.value)}
              style={{ flex: 1 }}
            />
            <button type="button" className="act-btn" onClick={() => setField("password", makePassword())}>
              Generate
            </button>
          </div>
          <p className="field-hint">At least 8 characters. You will see it once, after registering.</p>
          {errors.password && <p className="form-error">{errors.password}</p>}
        </div>
      </section>

      {submitError && <p className="form-error" style={{ marginBottom: 10 }}>{submitError}</p>}

      <button type="submit" className="btn btn-accent" disabled={saving}>
        {saving ? "Registering..." : "Register business"}
      </button>
    </form>
  );
}