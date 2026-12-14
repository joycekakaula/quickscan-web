import { getSession } from "./authApi";
import { activeStore } from "../utils/tenant";
import { ensureEvents, estimateCreatedAt } from "../utils/analytics";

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

function store() {
  const s = activeStore();
  if (!s) throw new Error("No business selected");
  return s;
}

// a as a percentage of b, or null when there is nothing to compare with
function rate(a, b) {
  return b > 0 ? (a / b) * 100 : null;
}

function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((x, y) => x - y);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// The figures for the analytics page. days: 7 or 30.
// Real backend: GET /admin/analytics.php?days=30 returns the same shape.
export async function getAnalytics(days = 30) {
  if (USE_MOCK) {
    await wait();
    const s = store();
    const events = ensureEvents(s);

    const since = Date.now() - days * 86400000;
    const inRange = events.filter((e) => new Date(e.at).getTime() >= since);
    const count = (type) => inRange.filter((e) => e.type === type).length;

    const totals = {
      scans: count("scan"),
      homeViews: count("home_view"),
      roomViews: count("room_view"),
      menuViews: count("menu_view"),
      bookingStarts: count("booking_start"),
      bookingRequests: count("booking_submitted"),
      orders: count("order_submitted"),
      serviceFormViews: count("service_form_view"),
      serviceRequests: count("service_request_submitted"),
      confirmedBookings: s.bookings.filter((b) => b.status === "confirmed").length,
    };

    const hasRooms = s.business.modules.includes("rooms");

    const funnel = hasRooms
      ? [
          { label: "QR scans", value: totals.scans },
          { label: "Room page views", value: totals.roomViews },
          { label: "Booking started", value: totals.bookingStarts },
          { label: "Request sent", value: totals.bookingRequests },
          { label: "Confirmed (all time)", value: totals.confirmedBookings },
        ]
      : [
          { label: "QR scans", value: totals.scans },
          { label: "Menu views", value: totals.menuViews },
          { label: "Orders sent", value: totals.orders },
        ];

    const rates = hasRooms
      ? [
          { label: "Room views that led to a booking start", value: rate(totals.bookingStarts, totals.roomViews) },
          { label: "Booking starts that became a request", value: rate(totals.bookingRequests, totals.bookingStarts) },
          { label: "Booking requests confirmed (all time)", value: rate(totals.confirmedBookings, s.bookings.length) },
          { label: "Service forms opened that became a request", value: rate(totals.serviceRequests, totals.serviceFormViews) },
        ]
      : [{ label: "Menu views that led to an order", value: rate(totals.orders, totals.menuViews) }];

    // How guest requests are handled (all requests, not only this period)
    const reqs = s.requests;
    const acknowledged = reqs.filter((r) => r.status !== "pending").length;
    const completed = reqs.filter((r) => r.status === "completed").length;

    const acceptTimes = reqs
      .filter((r) => r.acceptedAt)
      .map((r) => (new Date(r.acceptedAt).getTime() - estimateCreatedAt(r)) / 60000)
      .filter((m) => m >= 0);

    const completeTimes = reqs
      .filter((r) => r.completedAt)
      .map((r) => (new Date(r.completedAt).getTime() - estimateCreatedAt(r)) / 60000)
      .filter((m) => m >= 0);

    const lostBookings = s.bookings.filter((b) => b.status === "cancelled" || b.status === "declined").length;

    // Most viewed rooms
    const viewsByRoom = {};
    inRange
      .filter((e) => e.type === "room_view")
      .forEach((e) => {
        viewsByRoom[e.roomId] = (viewsByRoom[e.roomId] || 0) + 1;
      });
    const topRooms = Object.keys(viewsByRoom)
      .map((id) => {
        const room = s.rooms.find((r) => r.id === Number(id));
        return { name: room ? room.name : `Room ${id}`, views: viewsByRoom[id] };
      })
      .sort((a, b) => b.views - a.views);

    // Where guests scan from
    const bySource = {};
    inRange
      .filter((e) => e.type === "scan")
      .forEach((e) => {
        const label = e.entry || "Other";
        bySource[label] = (bySource[label] || 0) + 1;
      });
    const scanSources = Object.keys(bySource)
      .map((label) => ({ label, count: bySource[label] }))
      .sort((a, b) => b.count - a.count);

    return {
      sample: !!s.sampleEvents,
      days,
      type: s.business.type,
      totals,
      funnel,
      rates,
      requests: {
        total: reqs.length,
        acknowledgedPct: rate(acknowledged, reqs.length),
        completedPct: rate(completed, reqs.length),
        medianAcceptMin: median(acceptTimes),
        medianCompleteMin: median(completeTimes),
      },
      bookings: {
        total: s.bookings.length,
        lostPct: rate(lostBookings, s.bookings.length),
      },
      topRooms,
      scanSources,
    };
  }
  return request(`/admin/analytics.php?days=${days}`);
}