import { getSession } from "./authApi";
import { activeStore } from "../utils/tenant";
import { getPricing } from "../utils/pricing";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const BASE_URL = import.meta.env.VITE_API_BASE_URL;

const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms));

async function request(path, options = {}) {
  const session = getSession();
  const headers = { "Content-Type": "application/json" };
  if (session && session.token) headers.Authorization = `Bearer ${session.token}`;

  const res = await fetch(`${BASE_URL}${path}`, { headers, ...options });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

// The data of the business the logged-in staff member belongs to
function store() {
  const s = activeStore();
  if (!s) throw new Error("No business selected");
  return s;
}

function actor() {
  const s = getSession();
  return s ? s.name : "Staff";
}

function settingsOf(b) {
  return {
    name: b.name,
    tagline: b.tagline,
    contact: { ...b.contact },
    policies: { ...b.policies },
    pricing: getPricing(b),
  };
}

// Every action taken in this business's admin panel, newest first
export async function getActivity() {
  if (USE_MOCK) {
    await wait();
    return store().activity.map((a) => ({ ...a }));
  }
  return request("/admin/activity.php");
}

// Name, contact details, terms and prices of this business
export async function getSettings() {
  if (USE_MOCK) {
    await wait();
    return settingsOf(store().business);
  }
  return request("/admin/settings.php");
}

export async function saveSettings(data) {
  if (USE_MOCK) {
    await wait(400);
    const s = store();
    const b = s.business;

    b.name = data.name;
    b.tagline = data.tagline;
    b.contact = { ...data.contact };
    b.policies = { ...data.policies };
    b.pricing = { ...data.pricing };

    s.activity.unshift({
      id: Date.now(),
      text: `${actor()} updated the settings`,
      time: "Just now",
      tone: "blue",
    });

    return settingsOf(b);
  }
  return request("/admin/settings.php", { method: "PUT", body: JSON.stringify(data) });
}