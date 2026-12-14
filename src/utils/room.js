const KEY = "quickscan_room";

// Keep only letters, numbers and dashes, so odd links can't inject junk
export function cleanRoom(value) {
  return String(value || "").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 10);
}

export function saveRoomNumber(value) {
  try {
    sessionStorage.setItem(KEY, cleanRoom(value));
  } catch {
    // storage not available, ignore
  }
}

export function getRoomNumber() {
  try {
    return sessionStorage.getItem(KEY) || "";
  } catch {
    return "";
  }
}