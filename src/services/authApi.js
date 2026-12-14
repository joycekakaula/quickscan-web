import { getStore } from "../data/platform";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const BASE_URL = import.meta.env.VITE_API_BASE_URL;

const KEY = "quickscan_admin";
const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms));

// TEST ACCOUNTS: used only while VITE_USE_MOCK=true.
// Each business account belongs to ONE business. The Super Admin belongs to none.
// The real backend will check real accounts with hashed passwords.
const MOCK_STAFF = [
  { name: "QuickScan Owner", email: "owner@quickscan.example", password: "owner123", role: "superadmin", business: null },
  { name: "Admin Joyce", email: "manager@sunrisehotel.com", password: "manager123", role: "manager", business: "sunrise-hotel" },
  { name: "Reception Desk", email: "reception@sunrisehotel.com", password: "reception123", role: "reception", business: "sunrise-hotel" },
  { name: "Restaurant Team", email: "restaurant@sunrisehotel.com", password: "kitchen123", role: "restaurant", business: "sunrise-hotel" },
  { name: "Housekeeping Team", email: "housekeeping@sunrisehotel.com", password: "rooms123", role: "housekeeping", business: "sunrise-hotel" },
  { name: "River Manager", email: "manager@rivergrill.example", password: "grill123", role: "manager", business: "river-grill" },
  { name: "Grill Kitchen", email: "kitchen@rivergrill.example", password: "kitchen123", role: "restaurant", business: "river-grill" },
];

// Accounts added while the system is running (sample mode only)
export function addMockStaff(account) {
  const email = account.email.trim().toLowerCase();
  if (MOCK_STAFF.some((s) => s.email === email)) return;
  MOCK_STAFF.push({ ...account, email, custom: true });
}

export function getCustomStaff() {
  return MOCK_STAFF.filter((s) => s.custom);
}

export function isStaffEmailTaken(email) {
  const e = email.trim().toLowerCase();
  return MOCK_STAFF.some((s) => s.email === e);
}

// Everyone who belongs to one business
export function getStaffOfBusiness(slug) {
  return MOCK_STAFF.filter((s) => s.business === slug);
}

export function findStaff(email) {
  const e = email.trim().toLowerCase();
  return MOCK_STAFF.find((s) => s.email === e) || null;
}

export function updateMockStaff(email, changes) {
  const s = findStaff(email);
  if (s) Object.assign(s, changes);
  return s;
}

// Shown on the login pages in sample mode only
export const DEMO_ACCOUNTS = USE_MOCK
  ? MOCK_STAFF.map((s) => {
      const store = s.business ? getStore(s.business) : null;
      return {
        ...s,
        businessName: store ? store.business.name : "QuickScan Platform",
      };
    })
  : [];

export function getSession() {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;

    const s = JSON.parse(raw);
    // The Super Admin belongs to no business. Everyone else must belong to one.
    if (s.role !== "superadmin" && (!s.business || !s.modules)) {
      sessionStorage.removeItem(KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

function saveSession(user) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(user));
  } catch {
    // storage not available, the login lasts until the page reloads
  }
}

export async function login(email, password) {
  if (USE_MOCK) {
    await wait(400);

    const match = MOCK_STAFF.find(
      (s) => s.email === email.trim().toLowerCase() && s.password === password
    );
    // A switched-off account cannot sign in. The message stays the same on purpose.
    if (!match || match.active === false) throw new Error("Invalid login");

    if (match.role === "superadmin") {
      const owner = { name: match.name, email: match.email, role: "superadmin" };
      saveSession(owner);
      return owner;
    }

    const store = getStore(match.business);
    if (!store) throw new Error("Invalid login");

    const b = store.business;
    const user = {
      name: match.name,
      email: match.email,
      role: match.role,
      business: match.business,
      businessName: b.name,
      modules: b.modules,
      brand: b.brand,
    };
    saveSession(user);
    return user;
  }

  // Real backend: POST /admin/login.php returns
  // { user: { name, email, role, business, businessName, modules, brand }, token }
  // For the Super Admin: { user: { name, email, role: "superadmin" }, token }
  const res = await fetch(`${BASE_URL}/admin/login.php`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim(), password }),
  });
  if (!res.ok) throw new Error("Invalid login");

  const data = await res.json();
  const user = { ...data.user, token: data.token };
  saveSession(user);
  return user;
}

export function logout() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}