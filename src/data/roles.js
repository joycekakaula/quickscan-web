export const ROLE_LABELS = {
  manager: "Manager",
  reception: "Reception",
  restaurant: "Restaurant",
  housekeeping: "Housekeeping",
};

// Which admin pages each role may open
export const ROLE_PAGES = {
  manager: [
    "dashboard",
    "bookings",
    "requests",
    "rooms",
    "services",
    "menu",
    "qr-codes",
    "analytics",
    "activity",
    "team",
    "settings",
  ],
  reception: ["dashboard", "bookings", "requests", "rooms", "qr-codes"],
  restaurant: ["requests", "menu"],
  housekeeping: ["requests"],
};

// Which teams' requests each role handles. null means all teams.
export const ROLE_TEAMS = {
  manager: null,
  reception: null,
  restaurant: ["Restaurant"],
  housekeeping: ["Housekeeping", "Laundry"],
};

// Some pages only make sense for businesses that use a certain module.
// A restaurant has no rooms, so it has no Rooms, Bookings or Dashboard pages.
const PAGE_MODULE = {
  dashboard: "rooms",
  bookings: "rooms",
  rooms: "rooms",
  services: "services",
  menu: "menu",
};

export function canAccess(role, page, modules) {
  if (!(ROLE_PAGES[role] || []).includes(page)) return false;

  const needed = PAGE_MODULE[page];
  if (!needed || !modules) return true;
  return modules.includes(needed);
}

export function teamsFor(role) {
  return role in ROLE_TEAMS ? ROLE_TEAMS[role] : [];
}

// The roles a manager may give to team members, depending on what the business offers
export function assignableRoles(modules) {
  const m = modules || [];
  return m.includes("rooms")
    ? ["manager", "reception", "restaurant", "housekeeping"]
    : ["manager", "restaurant"];
}

// Where a person lands after logging in
export function landingPath(role, modules) {
  return canAccess(role, "dashboard", modules) ? "/admin" : "/admin/requests";
}