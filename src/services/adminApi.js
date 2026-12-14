import { getSession } from "./authApi";
import { teamsFor } from "../data/roles";
import { activeStore } from "../utils/tenant";
import { estimateCreatedAt } from "../utils/analytics";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const BASE_URL = import.meta.env.VITE_API_BASE_URL;

const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms));

// With the real backend, the login token tells the server which business this is.
// The browser never says "show me business X".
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

// The staff member who is logged in right now
function actor() {
  const s = getSession();
  return s ? s.name : "Staff";
}

// The teams this person may handle. null means all teams.
function myTeams() {
  const s = getSession();
  return s ? teamsFor(s.role) : [];
}

function logActivity(text, tone) {
  store().activity.unshift({ id: Date.now(), text, time: "Just now", tone });
}

// Everything the dashboard page needs in one call
export async function getDashboard() {
  if (USE_MOCK) {
    await wait();
    const s = store();

    const active = s.bookings.filter((b) => b.status !== "cancelled" && b.status !== "declined");
    const confirmed = s.bookings.filter((b) => b.status === "confirmed");

    return {
      stats: {
        totalBookings: s.bookings.length,
        confirmedRevenue: confirmed.reduce((sum, b) => sum + b.amount, 0),
        roomsBooked: s.roomStatus.occupied,
        totalGuests: active.reduce((sum, b) => sum + b.guests, 0),
        pendingBookings: s.bookings.filter((b) => b.status === "pending").length,
        pendingRequests: s.requests.filter((r) => r.status === "pending").length,
      },
      roomStatus: {
        available: s.roomStatus.total - s.roomStatus.occupied - s.roomStatus.maintenance,
        occupied: s.roomStatus.occupied,
        maintenance: s.roomStatus.maintenance,
      },
      recentBookings: [...s.bookings],
      recentRequests: [...s.requests],
      activity: s.activity.slice(0, 6),
    };
  }
  return request("/admin/dashboard.php");
}

/* ---------- Bookings ---------- */

export async function getBookings() {
  if (USE_MOCK) {
    await wait();
    return store().bookings.map((b) => ({ ...b }));
  }
  return request("/admin/bookings.php");
}

// status: "confirmed" | "declined" | "cancelled"
export async function updateBookingStatus(id, status) {
  if (USE_MOCK) {
    await wait(400);
    const booking = store().bookings.find((b) => b.id === id);
    if (!booking) throw new Error("Booking not found");

    booking.status = status;

    const tone = status === "confirmed" ? "green" : "orange";
    logActivity(`${actor()} ${status} booking ${booking.reference} (${booking.guestName})`, tone);

    return { ...booking };
  }
  return request("/admin/bookings.php", {
    method: "PATCH",
    body: JSON.stringify({ id, status }),
  });
}

/* ---------- Guest requests ---------- */

// Each person only gets the requests of their own team(s)
export async function getRequests() {
  if (USE_MOCK) {
    await wait();
    const teams = myTeams();
    return store()
      .requests.filter((r) => !teams || teams.includes(r.team))
      .map((r) => ({ ...r }));
  }
  return request("/admin/requests.php");
}

// status: "in progress" | "completed" | "declined"
export async function updateRequestStatus(id, status) {
  if (USE_MOCK) {
    await wait(400);
    const item = store().requests.find((r) => r.id === id);
    if (!item) throw new Error("Request not found");

    const teams = myTeams();
    if (teams && !teams.includes(item.team)) {
      throw new Error("Not allowed");
    }

    // Remember when it arrived, was accepted and was finished (used by the analytics page)
    const now = new Date().toISOString();
    if (!item.createdAt) item.createdAt = new Date(estimateCreatedAt(item)).toISOString();
    if (status === "in progress" && !item.acceptedAt) item.acceptedAt = now;
    if (status === "completed") {
      if (!item.acceptedAt) item.acceptedAt = now;
      item.completedAt = now;
    }

    item.status = status;

    const words = {
      "in progress": "accepted",
      completed: "completed",
      declined: "declined",
    };
    const tone = status === "declined" ? "orange" : status === "completed" ? "green" : "blue";
    logActivity(
      `${actor()} ${words[status]} ${item.type.toLowerCase()} ${item.reference} (room ${item.room})`,
      tone
    );

    return { ...item };
  }
  return request("/admin/requests.php", {
    method: "PATCH",
    body: JSON.stringify({ id, status }),
  });
}

/* ---------- Rooms ---------- */

export async function getAdminRooms() {
  if (USE_MOCK) {
    await wait();
    return store().rooms.map((r) => ({ ...r }));
  }
  return request("/admin/rooms.php");
}

// Create (no id) or update (with id) a room type
export async function saveRoom(data) {
  if (USE_MOCK) {
    await wait(400);
    const rooms = store().rooms;

    if (data.id) {
      const room = rooms.find((r) => r.id === data.id);
      if (!room) throw new Error("Room not found");

      const oldPrice = room.pricePerNight;
      Object.assign(room, data);

      if (oldPrice !== room.pricePerNight) {
        logActivity(
          `${actor()} changed the price of ${room.name} from K${oldPrice} to K${room.pricePerNight}`,
          "orange"
        );
      } else {
        logActivity(`${actor()} updated ${room.name}`, "blue");
      }
      return { ...room };
    }

    const newRoom = { ...data, id: Math.max(0, ...rooms.map((r) => r.id)) + 1 };
    rooms.push(newRoom);
    logActivity(`${actor()} added a new room type: ${newRoom.name}`, "green");
    return { ...newRoom };
  }

  if (data.id) {
    return request("/admin/rooms.php", { method: "PUT", body: JSON.stringify(data) });
  }
  return request("/admin/rooms.php", { method: "POST", body: JSON.stringify(data) });
}

export async function setRoomAvailability(id, available) {
  if (USE_MOCK) {
    await wait(300);
    const room = store().rooms.find((r) => r.id === id);
    if (!room) throw new Error("Room not found");

    room.available = available;
    logActivity(
      `${actor()} marked ${room.name} as ${available ? "available" : "unavailable"}`,
      available ? "green" : "orange"
    );
    return { ...room };
  }
  return request("/admin/rooms.php", {
    method: "PATCH",
    body: JSON.stringify({ id, available }),
  });
}

/* ---------- Services ---------- */

export async function getAdminServices() {
  if (USE_MOCK) {
    await wait();
    return store().services.map((s) => ({ ...s, active: s.active !== false }));
  }
  return request("/admin/services.php");
}

// Edit name, description and opening hours of a service
export async function saveService(data) {
  if (USE_MOCK) {
    await wait(400);
    const service = store().services.find((s) => s.id === data.id);
    if (!service) throw new Error("Service not found");

    const oldHours = service.hours;
    service.name = data.name;
    service.description = data.description;
    service.hours = data.hours;
    service.active = data.active;

    if (oldHours !== service.hours) {
      logActivity(
        `${actor()} changed ${service.name} hours from ${oldHours} to ${service.hours}`,
        "orange"
      );
    } else {
      logActivity(`${actor()} updated the ${service.name} service`, "blue");
    }
    return { ...service, active: service.active !== false };
  }
  return request("/admin/services.php", { method: "PUT", body: JSON.stringify(data) });
}

export async function setServiceActive(id, active) {
  if (USE_MOCK) {
    await wait(300);
    const service = store().services.find((s) => s.id === id);
    if (!service) throw new Error("Service not found");

    service.active = active;
    logActivity(
      `${actor()} switched ${service.name} ${active ? "on" : "off"}`,
      active ? "green" : "orange"
    );
    return { ...service, active };
  }
  return request("/admin/services.php", {
    method: "PATCH",
    body: JSON.stringify({ id, active }),
  });
}

/* ---------- Restaurant menu ---------- */

export async function getAdminMenu() {
  if (USE_MOCK) {
    await wait();
    return store().menu.map((m) => ({ ...m }));
  }
  return request("/admin/menu.php");
}

// Create (no id) or update (with id) a dish
export async function saveMenuItem(data) {
  if (USE_MOCK) {
    await wait(400);
    const menu = store().menu;

    if (data.id) {
      const item = menu.find((m) => m.id === data.id);
      if (!item) throw new Error("Dish not found");

      const oldPrice = item.price;
      Object.assign(item, data);

      if (oldPrice !== item.price) {
        logActivity(
          `${actor()} changed the price of ${item.name} from K${oldPrice} to K${item.price}`,
          "orange"
        );
      } else {
        logActivity(`${actor()} updated the dish ${item.name}`, "blue");
      }
      return { ...item };
    }

    const newItem = { ...data, id: Math.max(0, ...menu.map((m) => m.id)) + 1 };
    menu.push(newItem);
    logActivity(`${actor()} added a new dish: ${newItem.name}`, "green");
    return { ...newItem };
  }

  if (data.id) {
    return request("/admin/menu.php", { method: "PUT", body: JSON.stringify(data) });
  }
  return request("/admin/menu.php", { method: "POST", body: JSON.stringify(data) });
}

export async function setMenuAvailability(id, available) {
  if (USE_MOCK) {
    await wait(300);
    const item = store().menu.find((m) => m.id === id);
    if (!item) throw new Error("Dish not found");

    item.available = available;
    logActivity(
      `${actor()} marked ${item.name} as ${available ? "available" : "sold out"}`,
      available ? "green" : "orange"
    );
    return { ...item };
  }
  return request("/admin/menu.php", {
    method: "PATCH",
    body: JSON.stringify({ id, available }),
  });
}