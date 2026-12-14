import { getSession } from "../services/authApi";
import { getStore } from "../data/platform";

// The business named in the address, for example /b/river-grill
let publicSlug = null;

export function setPublicSlug(slug) {
  publicSlug = slug;
}

export function getPublicSlug() {
  return publicSlug;
}

function isAdminPath() {
  return /(^|\/)admin(\/|$)/.test(window.location.pathname);
}

// Which business are we working with right now?
// Staff screens use the business of the logged-in person; guest pages use the address.
export function activeSlug() {
  if (isAdminPath()) {
    const session = getSession();
    return session ? session.business || "sunrise-hotel" : null;
  }
  return publicSlug;
}

export function activeStore() {
  const slug = activeSlug();
  return slug ? getStore(slug) : null;
}