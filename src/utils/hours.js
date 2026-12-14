// Checks whether a service is open now, using text like "7:00 - 17:00" or "24 hours"
export function isOpenNow(hours, now = new Date()) {
  if (!hours) return true;
  if (/24/.test(hours)) return true;

  const m = hours.match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
  if (!m) return true;

  const start = Number(m[1]) * 60 + Number(m[2]);
  const end = Number(m[3]) * 60 + Number(m[4]);
  const current = now.getHours() * 60 + now.getMinutes();

  return current >= start && current < end;
}