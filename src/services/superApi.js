import { stores } from "../data/platform";
import { services as serviceTemplate } from "../data/services";
import { PLANS, businessMeta, platformActivity } from "../data/superData";
import { addMockStaff, isStaffEmailTaken, getSession } from "./authApi";
import { persistRegistered } from "./registry";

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

function actor() {
  const s = getSession();
  return s ? s.name : "Owner";
}

function today() {
  return new Date().toISOString().split("T")[0];
}

function nextMonth() {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  return d.toISOString().split("T")[0];
}

function logPlatform(text, tone) {
  platformActivity.unshift({ id: Date.now() + Math.random(), text, time: "Just now", tone });
}

// One row of facts about a business, for the owner screens
function summary(store) {
  const b = store.business;
  const meta = businessMeta[b.slug] || {};
  const plan = PLANS.find((p) => p.name === b.plan);

  return {
    slug: b.slug,
    name: b.name,
    type: b.type,
    status: b.status,
    plan: b.plan,
    price: plan ? plan.price : 0,
    modules: b.modules,
    contact: b.contact,
    contactPerson: meta.contactPerson || "",
    createdOn: meta.createdOn || "",
    renewsOn: meta.renewsOn || "",
    overdue: !!meta.renewsOn && meta.renewsOn < today(),
    bookings: store.bookings.length,
    pendingBookings: store.bookings.filter((x) => x.status === "pending").length,
    requests: store.requests.length,
    pendingRequests: store.requests.filter((x) => x.status === "pending").length,
  };
}

// The whole platform at a glance
export async function getOverview() {
  if (USE_MOCK) {
    await wait();
    const businesses = Object.values(stores).map(summary);
    const active = businesses.filter((b) => b.status === "active");

    return {
      totals: {
        businesses: businesses.length,
        active: active.length,
        inactive: businesses.length - active.length,
        monthlyIncome: active.reduce((sum, b) => sum + b.price, 0),
        pendingBookings: businesses.reduce((sum, b) => sum + b.pendingBookings, 0),
        pendingRequests: businesses.reduce((sum, b) => sum + b.pendingRequests, 0),
      },
      businesses,
    };
  }
  return request("/super/overview.php");
}

// Every registered business
export async function listAllBusinesses() {
  if (USE_MOCK) {
    await wait();
    return Object.values(stores).map(summary);
  }
  return request("/super/businesses.php");
}

// status: "active" | "inactive". An inactive business page shows "not available" to guests.
export async function setBusinessStatus(slug, status) {
  if (USE_MOCK) {
    await wait(300);
    const store = stores[slug];
    if (!store) throw new Error("Business not found");

    store.business.status = status;
    logPlatform(
      `${actor()} switched ${store.business.name} ${status === "active" ? "on" : "off"}`,
      status === "active" ? "green" : "orange"
    );
    persistRegistered();
    return summary(store);
  }
  return request("/super/businesses.php", {
    method: "PATCH",
    body: JSON.stringify({ slug, status }),
  });
}

/* ---------- Plans and subscriptions ---------- */

// The plans with how many businesses use each, plus every business's subscription
export async function getPlansOverview() {
  if (USE_MOCK) {
    await wait();
    const businesses = Object.values(stores).map(summary);

    const plans = PLANS.map((p) => {
      const mine = businesses.filter((b) => b.plan === p.name);
      const active = mine.filter((b) => b.status === "active");
      return {
        ...p,
        businesses: mine.length,
        monthly: active.reduce((sum, b) => sum + b.price, 0),
      };
    });

    return { plans, businesses };
  }
  return request("/super/plans.php");
}

export async function updatePlanPrice(id, price) {
  if (USE_MOCK) {
    await wait(300);
    const plan = PLANS.find((p) => p.id === id);
    if (!plan) throw new Error("Plan not found");

    const old = plan.price;
    plan.price = price;
    logPlatform(`${actor()} changed the ${plan.name} plan from K${old} to K${price} a month`, "orange");
    return { ...plan };
  }
  return request("/super/plans.php", { method: "PUT", body: JSON.stringify({ id, price }) });
}

export async function changeBusinessPlan(slug, planName) {
  if (USE_MOCK) {
    await wait(300);
    const store = stores[slug];
    if (!store) throw new Error("Business not found");

    const old = store.business.plan;
    store.business.plan = planName;
    logPlatform(`${actor()} moved ${store.business.name} from ${old} to ${planName}`, "blue");
    persistRegistered();
    return summary(store);
  }
  return request("/super/businesses.php", {
    method: "PATCH",
    body: JSON.stringify({ slug, plan: planName }),
  });
}

// Mark a business as paid for another month
export async function renewBusiness(slug) {
  if (USE_MOCK) {
    await wait(300);
    const store = stores[slug];
    if (!store) throw new Error("Business not found");

    if (!businessMeta[slug]) businessMeta[slug] = {};
    const meta = businessMeta[slug];

    // Renew from the renewal date, or from today if that date has passed
    const start =
      meta.renewsOn && meta.renewsOn > today() ? new Date(meta.renewsOn + "T00:00:00") : new Date();
    start.setMonth(start.getMonth() + 1);
    meta.renewsOn = start.toISOString().split("T")[0];

    logPlatform(`${actor()} renewed ${store.business.name} for one more month`, "green");
    persistRegistered();
    return summary(store);
  }
  return request("/super/businesses.php", {
    method: "PATCH",
    body: JSON.stringify({ slug, renew: true }),
  });
}

/* ---------- Platform activity ---------- */

export async function getPlatformActivity() {
  if (USE_MOCK) {
    await wait();
    return platformActivity.map((a) => ({ ...a }));
  }
  return request("/super/activity.php");
}

/* ---------- Registering a new business ---------- */

// What each type of business starts with. The business can change all of this later.
const HOTEL_DEFAULTS = {
  modules: ["rooms", "services", "menu"],
  spotLabel: "Room",
  features: [
    { icon: "bed", title: "Modern Rooms" },
    { icon: "bell", title: "Excellent Service" },
    { icon: "shield", title: "Safe & Secure" },
  ],
  policies: {
    checkIn: "Check-in from 14:00. Check-out by 11:00.",
    payment: "No payment is taken online. You pay at the property, or as agreed when we confirm your request.",
    cancellation: "Free cancellation up to 48 hours before check-in. Later cancellations may be charged the first night.",
  },
  reception: "Reception open 24 hours",
};

const TYPE_DEFAULTS = {
  hotel: HOTEL_DEFAULTS,
  lodge: HOTEL_DEFAULTS,
  restaurant: {
    modules: ["menu"],
    spotLabel: "Table",
    features: [
      { icon: "bell", title: "Friendly Service" },
      { icon: "shield", title: "Clean & Safe" },
    ],
    policies: {
      checkIn: "",
      payment: "Pay at your table or as agreed with the restaurant.",
      cancellation: "",
    },
    reception: "Open daily 10:00 - 22:00",
  },
};

// Registers a business and its first manager account.
// data: { name, type, slug, plan, brand, phone, email, address, managerName, managerEmail, password }
export async function registerBusiness(data) {
  if (USE_MOCK) {
    await wait(500);

    if (stores[data.slug]) throw new Error("slug-taken");

    const managerEmail = data.managerEmail.trim().toLowerCase();
    if (isStaffEmailTaken(managerEmail)) throw new Error("email-taken");

    const defaults = TYPE_DEFAULTS[data.type] || TYPE_DEFAULTS.hotel;
    const nextId = Math.max(0, ...Object.values(stores).map((s) => s.business.id || 0)) + 1;

    const business = {
      id: nextId,
      slug: data.slug,
      type: data.type,
      name: data.name,
      tagline: `Welcome to ${data.name}.`,
      currency: "K",
      spotLabel: defaults.spotLabel,
      modules: [...defaults.modules],
      brand: { ...data.brand },
      plan: data.plan,
      status: "active",
      features: defaults.features.map((f) => ({ ...f })),
      contact: {
        phone: data.phone,
        whatsapp: "",
        email: data.email,
        address: data.address,
        reception: defaults.reception,
      },
      policies: { ...defaults.policies },
    };

    // A hotel or lodge starts with the standard services. A restaurant has none.
    const startServices = defaults.modules.includes("services")
      ? JSON.parse(JSON.stringify(serviceTemplate)).map((s) => ({ ...s, active: true }))
      : [];

    stores[data.slug] = {
      business,
      rooms: [],
      services: startServices,
      menu: [],
      bookings: [],
      requests: [],
      roomStatus: { total: 0, occupied: 0, maintenance: 0 },
      activity: [
        {
          id: Date.now(),
          text: `${data.name} was registered on the ${data.plan} plan`,
          time: "Just now",
          tone: "green",
        },
      ],
    };

    businessMeta[data.slug] = {
      createdOn: today(),
      renewsOn: nextMonth(),
      contactPerson: data.managerName,
    };

    addMockStaff({
      name: data.managerName,
      email: managerEmail,
      password: data.password,
      role: "manager",
      business: data.slug,
    });

    logPlatform(`${actor()} registered ${data.name} on the ${data.plan} plan`, "green");

    persistRegistered();

    return {
      business: summary(stores[data.slug]),
      login: { email: managerEmail, password: data.password },
    };
  }

  // Real backend: creates the business, its first manager account and starting records.
  // Returns { business, login: { email, password } } (a temporary password)
  return request("/super/businesses.php", { method: "POST", body: JSON.stringify(data) });
}