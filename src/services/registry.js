import { stores } from "../data/platform";
import { businessMeta } from "../data/superData";
import { addMockStaff, getCustomStaff } from "./authApi";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const KEY = "quickscan_registered";

// The two sample businesses always reset on reload. Only NEW businesses are remembered.
const BASE_SLUGS = ["sunrise-hotel", "river-grill"];

// TESTING AID: remembers newly registered businesses in this browser.
// With the real backend, the database does this and these functions do nothing.
export function persistRegistered() {
  if (!USE_MOCK) return;
  try {
    const saved = {
      stores: {},
      meta: {},
      staff: getCustomStaff().filter((s) => !BASE_SLUGS.includes(s.business)),
    };

    Object.keys(stores).forEach((slug) => {
      if (!BASE_SLUGS.includes(slug)) {
        saved.stores[slug] = stores[slug];
        saved.meta[slug] = businessMeta[slug];
      }
    });

    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // storage not available, ignore
  }
}

export function restoreRegistered() {
  if (!USE_MOCK) return;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return;

    const saved = JSON.parse(raw);

    Object.keys(saved.stores || {}).forEach((slug) => {
      if (!stores[slug]) stores[slug] = saved.stores[slug];
    });
    Object.assign(businessMeta, saved.meta || {});
    (saved.staff || []).forEach(addMockStaff);
  } catch {
    // damaged saved data, ignore it
  }
}

export function clearRegistered() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}