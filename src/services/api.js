import { stores, getStore } from "../data/platform";
import { activeSlug, activeStore } from "../utils/tenant";
import { track } from "../utils/analytics";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const BASE_URL = import.meta.env.VITE_API_BASE_URL;

const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms));

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

// Adds the business to every real request, for example /rooms.php?business=river-grill
function forBusiness(path) {
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}business=${activeSlug()}`;
}

function store() {
  const s = activeStore();
  if (!s) throw new Error("No business selected");
  return s;
}

// A business by its address name, or null if it does not exist
export async function getBusiness(slug) {
  if (USE_MOCK) {
    await wait();
    const s = getStore(slug);
    return s ? s.business : null;
  }
  return request(`/business.php?slug=${encodeURIComponent(slug)}`);
}

// All active businesses
export async function listBusinesses() {
  if (USE_MOCK) {
    await wait();
    return Object.values(stores)
      .map((s) => s.business)
      .filter((b) => b.status === "active");
  }
  return request("/businesses.php");
}

// The business record of the page being viewed (name, contact, colours, modules...)
export async function getHotel() {
  if (USE_MOCK) {
    await wait();
    return store().business;
  }
  return request(`/business.php?slug=${activeSlug()}`);
}

export async function getRooms() {
  if (USE_MOCK) {
    await wait();
    return store().rooms;
  }
  return request(forBusiness("/rooms.php"));
}

export async function getRoom(id) {
  if (USE_MOCK) {
    await wait();
    return store().rooms.find((r) => r.id === Number(id)) ?? null;
  }
  return request(forBusiness(`/rooms.php?id=${id}`));
}

// Guests only see services that staff have switched on
export async function getServices() {
  if (USE_MOCK) {
    await wait();
    return store().services.filter((s) => s.active !== false);
  }
  return request(forBusiness("/services.php"));
}

export async function getService(id) {
  if (USE_MOCK) {
    await wait();
    const service = store().services.find((s) => s.id === Number(id));
    return service && service.active !== false ? service : null;
  }
  return request(forBusiness(`/services.php?id=${id}`));
}

export async function getMenu() {
  if (USE_MOCK) {
    await wait();
    return store().menu;
  }
  return request(forBusiness("/menu.php"));
}

// A booking is a REQUEST until the business confirms it
export async function createBookingRequest(data) {
  if (USE_MOCK) {
    await wait(600);
    const result = {
      reference: "QS-" + Math.floor(100000 + Math.random() * 900000),
      status: "pending",
      ...data,
    };
    track("booking_submitted", { roomId: data.roomId });
    return result;
  }
  // With the real backend, the server records the booking itself
  return request("/bookings.php", {
    method: "POST",
    body: JSON.stringify({ ...data, business: activeSlug() }),
  });
}

// A food order is a REQUEST for the kitchen until staff accept it
export async function createFoodOrder(data) {
  if (USE_MOCK) {
    await wait(600);
    const result = {
      reference: "FO-" + Math.floor(1000 + Math.random() * 9000),
      status: "pending",
      ...data,
    };
    track("order_submitted");
    return result;
  }
  return request("/orders.php", {
    method: "POST",
    body: JSON.stringify({ ...data, business: activeSlug() }),
  });
}

// A service request (laundry, transport, housekeeping) for staff to fulfil
export async function createServiceRequest(data) {
  if (USE_MOCK) {
    await wait(600);
    const result = {
      reference: "SR-" + Math.floor(1000 + Math.random() * 9000),
      status: "pending",
      ...data,
    };
    track("service_request_submitted", { serviceId: data.serviceId });
    return result;
  }
  return request("/service-requests.php", {
    method: "POST",
    body: JSON.stringify({ ...data, business: activeSlug() }),
  });
}