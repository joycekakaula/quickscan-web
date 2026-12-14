import { useEffect, useState } from "react";
import { addTeamMember, getTeam, resetTeamPassword, updateTeamMember } from "../services/teamApi";
import { getHotel } from "../services/api";
import { ROLE_LABELS, assignableRoles } from "../data/roles";
import "../styles/booking.css";
import "../styles/dashboard.css";
import "../styles/bookings.css";
import "../styles/adminrooms.css";

const EMPTY = { name: "", email: "", role: "reception", password: "" };

// A temporary password the person is asked to change later
function makePassword() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const numbers = new Uint32Array(10);
  crypto.getRandomValues(numbers);
  return Array.from(numbers, (n) => chars[n % chars.length]).join("");
}

export default function TeamPage() {
  const [team, setTeam] = useState([]);
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [adding, setAdding] = useState(null); // form values, or null
  const [errors, setErrors] = useState({});
  const [changing, setChanging] = useState(null); // { email, name, role }
  const [creds, setCreds] = useState(null); // { title, email, password }
  const [saving, setSaving] = useState(false);
  const [busyEmail, setBusyEmail] = useState(null);
  const [message, setMessage] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    Promise.all([getTeam(), getHotel()])
      .then(([t, b]) => {
        setTeam(t);
        setBusiness(b);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  function validate() {
    const e = {};
    if (adding.name.trim().length < 2) e.name = "Please enter the person's name.";
    if (!/^\S+@\S+\.\S+$/.test(adding.email.trim())) e.email = "Please enter a valid email address.";
    if (adding.password.length < 8) e.password = "The password needs at least 8 characters.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleAdd(ev) {
    ev.preventDefault();
    if (!validate()) return;

    setSaving(true);
    setMessage(null);
    try {
      const member = await addTeamMember({
        name: adding.name.trim(),
        email: adding.email.trim(),
        role: adding.role,
        password: adding.password,
      });
      setTeam((prev) => [...prev, member]);
      setCreds({
        title: `${member.name} was added`,
        email: member.email,
        password: adding.password,
      });
      setAdding(null);
    } catch (err) {
      if (err.message === "email-taken") {
        setErrors({ email: "That email address already has an account." });
      } else {
        setMessage({ text: "Could not add the person. Please try again.", error: true });
      }
    } finally {
      setSaving(false);
    }
  }

  async function saveRole(ev) {
    ev.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const updated = await updateTeamMember(changing.email, { role: changing.role });
      setTeam((prev) => prev.map((m) => (m.email === updated.email ? updated : m)));
      setMessage({ text: `${updated.name} is now ${ROLE_LABELS[updated.role]}.` });
      setChanging(null);
    } catch {
      setMessage({ text: "Could not change the role. Please try again.", error: true });
    } finally {
      setSaving(false);
    }
  }

  async function toggle(m) {
    if (m.active && !window.confirm(`Switch off ${m.name}? They will not be able to sign in.`)) return;

    setBusyEmail(m.email);
    setMessage(null);
    try {
      const updated = await updateTeamMember(m.email, { active: !m.active });
      setTeam((prev) => prev.map((x) => (x.email === updated.email ? updated : x)));
      setMessage({ text: `${updated.name}'s account is now ${updated.active ? "on" : "off"}.` });
    } catch {
      setMessage({ text: "Could not update the account. Please try again.", error: true });
    } finally {
      setBusyEmail(null);
    }
  }

  async function reset(m) {
    if (!window.confirm(`Give ${m.name} a new temporary password? Their old password will stop working.`)) {
      return;
    }

    setBusyEmail(m.email);
    setMessage(null);
    try {
      const password = makePassword();
      await resetTeamPassword(m.email, password);
      setCreds({ title: `New password for ${m.name}`, email: m.email, password });
    } catch {
      setMessage({ text: "Could not reset the password. Please try again.", error: true });
    } finally {
      setBusyEmail(null);
    }
  }

  function copyPassword() {
    navigator.clipboard
      .writeText(creds.password)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => {});
  }

  if (loading) return <p>Loading...</p>;
  if (error || !business) return <p>Could not load the team. Please try again.</p>;

  const roles = assignableRoles(business.modules);

  return (
    <>
      {message && (
        <div className={`toast ${message.error ? "error" : ""}`}>{message.text}</div>
      )}

      <div className="rooms-head">
        <p>
          {team.length} team member{team.length === 1 ? "" : "s"}. Each person sees only the pages
          their role allows.
        </p>
        <button
          className="btn btn-accent"
          onClick={() => {
            setErrors({});
            setAdding({ ...EMPTY, role: roles.includes("reception") ? "reception" : roles[0] });
          }}
        >
          + Add team member
        </button>
      </div>

      <section className="dash-card">
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {team.map((m) => (
                <tr key={m.email}>
                  <td>
                    <strong>{m.name}</strong>
                    {m.isYou && <span style={{ color: "var(--muted)", fontSize: "0.8rem" }}> (you)</span>}
                  </td>
                  <td>{m.email}</td>
                  <td>{ROLE_LABELS[m.role] || m.role}</td>
                  <td>
                    <span className={`status-pill ${m.active ? "confirmed" : "declined"}`}>
                      {m.active ? "Active" : "Off"}
                    </span>
                  </td>
                  <td>
                    {m.isYou ? (
                      <span style={{ color: "var(--muted)", fontSize: "0.85rem" }}>This is you</span>
                    ) : (
                      <div className="row-actions" style={{ flexWrap: "wrap" }}>
                        <button
                          className="act-btn"
                          onClick={() => setChanging({ email: m.email, name: m.name, role: m.role })}
                        >
                          Change role
                        </button>
                        <button className="act-btn" disabled={busyEmail === m.email} onClick={() => reset(m)}>
                          Reset password
                        </button>
                        <button
                          className={`act-btn ${m.active ? "danger" : "confirm"}`}
                          disabled={busyEmail === m.email}
                          onClick={() => toggle(m)}
                        >
                          {m.active ? "Switch off" : "Switch on"}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p style={{ marginTop: 14, fontSize: "0.82rem", color: "var(--muted)" }}>
        Passwords are shown only once, when you create or reset them. Ask each person to change their
        password after signing in. A switched-off account cannot sign in.
      </p>

      {adding && (
        <div className="modal-overlay" onClick={() => setAdding(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Add team member</h3>
              <button className="modal-close" onClick={() => setAdding(null)} aria-label="Close">
                ✕
              </button>
            </div>

            <form className="room-form" onSubmit={handleAdd} noValidate>
              <div className="form-field">
                <label htmlFor="tname">Name</label>
                <input
                  id="tname"
                  value={adding.name}
                  onChange={(e) => setAdding({ ...adding, name: e.target.value })}
                />
                {errors.name && <p className="form-error">{errors.name}</p>}
              </div>

              <div className="form-field">
                <label htmlFor="temail">Email</label>
                <input
                  id="temail"
                  value={adding.email}
                  onChange={(e) => setAdding({ ...adding, email: e.target.value })}
                />
                {errors.email && <p className="form-error">{errors.email}</p>}
              </div>

              <div className="form-field">
                <label htmlFor="trole">Role</label>
                <select
                  id="trole"
                  value={adding.role}
                  onChange={(e) => setAdding({ ...adding, role: e.target.value })}
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="tpass">Temporary password</label>
                <div style={{ display: "flex", gap: 10 }}>
                  <input
                    id="tpass"
                    value={adding.password}
                    onChange={(e) => setAdding({ ...adding, password: e.target.value })}
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    className="act-btn"
                    onClick={() => setAdding({ ...adding, password: makePassword() })}
                  >
                    Generate
                  </button>
                </div>
                <p className="field-hint">At least 8 characters.</p>
                {errors.password && <p className="form-error">{errors.password}</p>}
              </div>

              <div className="modal-actions">
                <button type="submit" className="btn btn-accent" disabled={saving}>
                  {saving ? "Adding..." : "Add"}
                </button>
                <button type="button" className="act-btn" onClick={() => setAdding(null)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {changing && (
        <div className="modal-overlay" onClick={() => setChanging(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Change role for {changing.name}</h3>
              <button className="modal-close" onClick={() => setChanging(null)} aria-label="Close">
                ✕
              </button>
            </div>

            <form className="room-form" onSubmit={saveRole} noValidate>
              <div className="form-field">
                <label htmlFor="crole">Role</label>
                <select
                  id="crole"
                  value={changing.role}
                  onChange={(e) => setChanging({ ...changing, role: e.target.value })}
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                  ))}
                </select>
              </div>

              <div className="modal-actions">
                <button type="submit" className="btn btn-accent" disabled={saving}>Save</button>
                <button type="button" className="act-btn" onClick={() => setChanging(null)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {creds && (
        <div className="modal-overlay" onClick={() => setCreds(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>{creds.title}</h3>
              <button className="modal-close" onClick={() => setCreds(null)} aria-label="Close">
                ✕
              </button>
            </div>

            <div className="detail-line"><span>Sign in at</span><span>{window.location.origin}/admin/login</span></div>
            <div className="detail-line"><span>Email</span><span>{creds.email}</span></div>
            <div className="detail-line"><span>Temporary password</span><span>{creds.password}</span></div>

            <div className="detail-notes">
              This password is shown only now. Give it to the person and ask them to change it after
              signing in.
            </div>

            <div className="modal-actions">
              <button className="act-btn" onClick={copyPassword}>
                {copied ? "Copied" : "Copy password"}
              </button>
              <button className="btn btn-accent" onClick={() => setCreds(null)}>Done</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}