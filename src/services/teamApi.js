import {
  addMockStaff,
  findStaff,
  getSession,
  getStaffOfBusiness,
  isStaffEmailTaken,
  updateMockStaff,
} from "./authApi";
import { activeStore } from "../utils/tenant";
import { ROLE_LABELS, assignableRoles } from "../data/roles";
import { persistRegistered } from "./registry";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const BASE_URL = import.meta.env.VITE_API_BASE_URL;

const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms));

// With the real backend, the login token tells the server which business this is.
async function request(path, options = {}) {
  const session = getSession();
  const headers = { "Content-Type": "application/json" };
  if (session && session.token) headers.Authorization = `Bearer ${session.token}`;

  const res = await fetch(`${BASE_URL}${path}`, { headers, ...options });
  if (!res.ok) {
    let reason = `Request failed: ${res.status}`;
    try {
      const body = await res.json();
      if (body && body.error) reason = body.error;
    } catch {
      // no readable message, keep the default
    }
    throw new Error(reason);
  }
  return res.json();
}

function store() {
  const s = activeStore();
  if (!s) throw new Error("No business selected");
  return s;
}

function logActivity(text, tone) {
  store().activity.unshift({ id: Date.now() + Math.random(), text, time: "Just now", tone });
}

// What the screen is allowed to know about a person (never the password)
function publicView(staff, myEmail) {
  return {
    name: staff.name,
    email: staff.email,
    role: staff.role,
    active: staff.active !== false,
    isYou: staff.email === myEmail,
  };
}

// Looks up a person and checks they belong to the logged-in manager's own business
function ownMember(email, session) {
  const person = findStaff(email);
  if (!person || person.business !== session.business) throw new Error("not-found");
  return person;
}

export async function getTeam() {
  if (USE_MOCK) {
    await wait();
    const session = getSession();
    return getStaffOfBusiness(session.business).map((s) => publicView(s, session.email));
  }
  return request("/admin/team.php");
}

// data: { name, email, role, password }
export async function addTeamMember(data) {
  if (USE_MOCK) {
    await wait(400);
    const session = getSession();

    if (session.role !== "manager") throw new Error("not-allowed");
    if (!assignableRoles(store().business.modules).includes(data.role)) throw new Error("role-not-allowed");

    const email = data.email.trim().toLowerCase();
    if (isStaffEmailTaken(email)) throw new Error("email-taken");

    addMockStaff({
      name: data.name.trim(),
      email,
      password: data.password,
      role: data.role,
      business: session.business,
      active: true,
    });

    logActivity(`${session.name} added ${data.name.trim()} to the team as ${ROLE_LABELS[data.role]}`, "green");
    persistRegistered();

    return publicView(findStaff(email), session.email);
  }
  return request("/admin/team.php", { method: "POST", body: JSON.stringify(data) });
}

// changes: { role } or { active }
export async function updateTeamMember(email, changes) {
  if (USE_MOCK) {
    await wait(300);
    const session = getSession();

    if (session.role !== "manager") throw new Error("not-allowed");
    const person = ownMember(email, session);
    if (person.email === session.email) throw new Error("cannot-edit-yourself");

    if (changes.role !== undefined) {
      if (!assignableRoles(store().business.modules).includes(changes.role)) {
        throw new Error("role-not-allowed");
      }
      const old = person.role;
      updateMockStaff(email, { role: changes.role });
      logActivity(
        `${session.name} changed ${person.name} from ${ROLE_LABELS[old]} to ${ROLE_LABELS[changes.role]}`,
        "blue"
      );
    }

    if (changes.active !== undefined) {
      updateMockStaff(email, { active: changes.active });
      logActivity(
        `${session.name} switched ${person.name}'s account ${changes.active ? "on" : "off"}`,
        changes.active ? "green" : "orange"
      );
    }

    persistRegistered();
    return publicView(findStaff(email), session.email);
  }
  return request("/admin/team.php", { method: "PATCH", body: JSON.stringify({ email, ...changes }) });
}

export async function resetTeamPassword(email, password) {
  if (USE_MOCK) {
    await wait(300);
    const session = getSession();

    if (session.role !== "manager") throw new Error("not-allowed");
    const person = ownMember(email, session);
    if (person.email === session.email) throw new Error("cannot-edit-yourself");

    updateMockStaff(email, { password });
    logActivity(`${session.name} reset the password of ${person.name}`, "orange");
    persistRegistered();

    return { email, password };
  }
  return request("/admin/team.php", { method: "PATCH", body: JSON.stringify({ email, password }) });
}