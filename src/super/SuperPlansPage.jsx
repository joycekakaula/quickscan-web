import { useEffect, useState } from "react";
import {
  getPlansOverview,
  updatePlanPrice,
  changeBusinessPlan,
  renewBusiness,
} from "../services/superApi";
import "../styles/booking.css";
import "../styles/dashboard.css";
import "../styles/bookings.css";
import "../styles/adminrooms.css";

function formatDate(iso) {
  if (!iso) return "-";
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function SuperPlansPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const [editingPlan, setEditingPlan] = useState(null); // { id, name, price }
  const [priceError, setPriceError] = useState("");
  const [changing, setChanging] = useState(null); // { slug, name, plan }

  function load() {
    return getPlansOverview().then(setData).catch(() => setError(true));
  }

  useEffect(() => {
    load();
  }, []);

  async function savePrice(ev) {
    ev.preventDefault();
    const price = Number(editingPlan.price);
    if (!(price > 0)) {
      setPriceError("Enter a price above 0.");
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      await updatePlanPrice(editingPlan.id, price);
      await load();
      setMessage({ text: `The ${editingPlan.name} plan is now K${price} a month.` });
      setEditingPlan(null);
    } catch {
      setMessage({ text: "Could not change the price. Please try again.", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function savePlanChange(ev) {
    ev.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await changeBusinessPlan(changing.slug, changing.plan);
      await load();
      setMessage({ text: `${changing.name} is now on the ${changing.plan} plan.` });
      setChanging(null);
    } catch {
      setMessage({ text: "Could not change the plan. Please try again.", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function renew(b) {
    setBusy(true);
    setMessage(null);
    try {
      await renewBusiness(b.slug);
      await load();
      setMessage({ text: `${b.name} was renewed for one more month.` });
    } catch {
      setMessage({ text: "Could not renew. Please try again.", error: true });
    } finally {
      setBusy(false);
    }
  }

  if (error) return <p>Could not load the plans. Please try again.</p>;
  if (!data) return <p>Loading...</p>;

  const { plans, businesses } = data;
  const total = plans.reduce((sum, p) => sum + p.monthly, 0);

  function subscriptionPill(b) {
    if (b.status !== "active") return <span className="status-pill declined">Off</span>;
    if (b.overdue) return <span className="status-pill pending">Overdue</span>;
    return <span className="status-pill confirmed">Active</span>;
  }

  return (
    <>
      {message && (
        <div className={`toast ${message.error ? "error" : ""}`}>{message.text}</div>
      )}

      <div className="rooms-head">
        <p>
          Monthly subscriptions from active businesses: <strong>K{total.toLocaleString()}</strong>.
          Plans are labels for now: the system does not limit features by plan yet.
        </p>
      </div>

      <div className="arooms-grid">
        {plans.map((p) => (
          <article key={p.id} className="aroom-card">
            <div className="aroom-body">
              <h3>{p.name}</h3>
              <p className="aroom-desc">{p.description}</p>

              <div className="aroom-meta">
                <div className="aroom-price">
                  K{p.price.toLocaleString()} <span>/ month</span>
                </div>
                <div className="aroom-guests">
                  {p.businesses} business{p.businesses === 1 ? "" : "es"}
                </div>
              </div>

              <div className="aroom-amenities">
                {p.includes.map((i) => (
                  <span key={i}>{i}</span>
                ))}
              </div>

              <div className="aroom-actions">
                <button
                  className="act-btn"
                  onClick={() => {
                    setPriceError("");
                    setEditingPlan({ id: p.id, name: p.name, price: p.price });
                  }}
                >
                  Change price
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      <h2 className="qr-section-title" style={{ margin: "28px 0 12px", fontSize: "1.2rem" }}>
        Subscriptions
      </h2>

      <section className="dash-card">
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Business</th>
                <th>Plan</th>
                <th>Price</th>
                <th>Renews</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {businesses.map((b) => (
                <tr key={b.slug}>
                  <td><strong>{b.name}</strong></td>
                  <td>{b.plan}</td>
                  <td>K{b.price.toLocaleString()}</td>
                  <td>{formatDate(b.renewsOn)}</td>
                  <td>{subscriptionPill(b)}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="act-btn"
                        onClick={() => setChanging({ slug: b.slug, name: b.name, plan: b.plan })}
                      >
                        Change plan
                      </button>
                      <button className="act-btn confirm" disabled={busy} onClick={() => renew(b)}>
                        Mark renewed
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p style={{ marginTop: 14, fontSize: "0.82rem", color: "var(--muted)" }}>
        "Mark renewed" adds one month to the renewal date. Payments are not collected by the system
        yet, so the owners record them here by hand. Plan prices are sample amounts.
      </p>

      {editingPlan && (
        <div className="modal-overlay" onClick={() => setEditingPlan(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>{editingPlan.name} plan price</h3>
              <button className="modal-close" onClick={() => setEditingPlan(null)} aria-label="Close">
                ✕
              </button>
            </div>

            <form className="room-form" onSubmit={savePrice} noValidate>
              <div className="form-field">
                <label htmlFor="pprice">Price per month (K)</label>
                <input
                  id="pprice"
                  type="number"
                  min="1"
                  value={editingPlan.price}
                  onChange={(e) => setEditingPlan({ ...editingPlan, price: e.target.value })}
                />
                {priceError && <p className="form-error">{priceError}</p>}
              </div>

              <div className="modal-actions">
                <button type="submit" className="btn btn-accent" disabled={busy}>Save</button>
                <button type="button" className="act-btn" onClick={() => setEditingPlan(null)}>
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
              <h3>Change plan for {changing.name}</h3>
              <button className="modal-close" onClick={() => setChanging(null)} aria-label="Close">
                ✕
              </button>
            </div>

            <form className="room-form" onSubmit={savePlanChange} noValidate>
              <div className="form-field">
                <label htmlFor="pchange">Plan</label>
                <select
                  id="pchange"
                  value={changing.plan}
                  onChange={(e) => setChanging({ ...changing, plan: e.target.value })}
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name} (K{p.price} a month)
                    </option>
                  ))}
                </select>
              </div>

              <div className="modal-actions">
                <button type="submit" className="btn btn-accent" disabled={busy}>Save</button>
                <button type="button" className="act-btn" onClick={() => setChanging(null)}>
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