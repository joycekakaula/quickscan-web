import { getPublicSlug } from "./tenant";
import { getStore } from "../data/platform";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const BASE_URL = import.meta.env.VITE_API_BASE_URL;

// These two sample businesses start with example figures so the analytics page is not empty
const SAMPLE_SLUGS = ["sunrise-hotel", "river-grill"];

let lastKey = "";
let lastAt = 0;

// Notes that something happened on a guest page (a scan, a view, a request sent).
// It records only the kind of event and the time. Never names, phone numbers or messages.
export function track(type, meta = {}) {
  const slug = getPublicSlug();
  if (!slug) return;

  // The same event twice within a second is one event (React repeats effects while developing)
  const key = type + JSON.stringify(meta);
  const now = Date.now();
  if (key === lastKey && now - lastAt < 1000) return;
  lastKey = key;
  lastAt = now;

  if (USE_MOCK) {
    const store = getStore(slug);
    if (!store) return;
    if (!store.events) store.events = [];
    store.events.push({ type, at: new Date().toISOString(), ...meta });
    return;
  }

  // Real backend: POST /track.php { business, type, ...meta }. Counting must never break the page.
  try {
    fetch(`${BASE_URL}/track.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ business: slug, type, ...meta }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore
  }
}

// ---------- Sample figures (sample mode only) ----------

// Spreads `count` events over the last 30 days in a repeatable way
function spread(type, count, extra = () => ({})) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const day = (i * 7 + 3) % 30;
    const minutes = (i * 137) % 1440;
    const at = new Date(Date.now() - day * 86400000 - minutes * 60000).toISOString();
    out.push({ type, at, ...extra(i) });
  }
  return out;
}

function seedFor(store) {
  const b = store.business;

  if (b.modules.includes("rooms")) {
    const roomIds = store.rooms.length ? store.rooms.map((r) => r.id) : [1];
    const serviceIds = store.services.length ? store.services.map((s) => s.id) : [1];
    const entries = ["Room codes", "Room codes", "Reception code", "Menu code", "Services code"];

    return [
      ...spread("scan", 96, (i) => ({ entry: entries[i % entries.length] })),
      ...spread("home_view", 140),
      ...spread("room_view", 118, (i) => ({ roomId: roomIds[(i * 3 + (i % 2)) % roomIds.length] })),
      ...spread("booking_start", 22, (i) => ({ roomId: roomIds[i % roomIds.length] })),
      ...spread("booking_submitted", store.bookings.length),
      ...spread("menu_view", 64),
      ...spread("order_submitted", 9),
      ...spread("service_form_view", 41, (i) => ({ serviceId: serviceIds[i % serviceIds.length] })),
      ...spread("service_request_submitted", 12),
    ];
  }

  const entries = ["Table codes", "Table codes", "Table codes", "Menu code"];
  return [
    ...spread("scan", 150, (i) => ({ entry: entries[i % entries.length] })),
    ...spread("home_view", 110),
    ...spread("menu_view", 180),
    ...spread("order_submitted", 46),
  ];
}

// The events of a business. The two sample businesses get example figures added once.
export function ensureEvents(store) {
  if (SAMPLE_SLUGS.includes(store.business.slug) && store.sampleEvents === undefined) {
    const real = store.events || [];
    store.events = [...seedFor(store), ...real];
    store.sampleEvents = true;
  }
  if (!store.events) store.events = [];
  return store.events;
}

// "10 mins ago" becomes a time. Real requests carry an exact createdAt.
export function estimateCreatedAt(request) {
  if (request.createdAt) return new Date(request.createdAt).getTime();

  const m = (request.time || "").match(/(\d+)\s*(min|hour|day)/i);
  const unit = { min: 60000, hour: 3600000, day: 86400000 };
  if (!m) return Date.now();
  return Date.now() - Number(m[1]) * unit[m[2].toLowerCase()];
}