export function statusOf(letter, now) {
  if (letter.opened) return "Opened";
  return Date.parse(letter.unlock_at) <= now ? "Ready" : "Sealed";
}

export function dateText(value, time = false) {
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(time && { hour: "numeric", minute: "2-digit" }),
  });
}

export function countdown(when, now) {
  const seconds = Math.ceil(Math.max(0, Date.parse(when) - now) / 1000);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor(seconds / 60) % 60;
  if (days) return `${days}d ${hours}h ${minutes}m`;
  if (hours) return `${hours}h ${minutes}m`;
  return `${minutes}m ${seconds % 60}s`;
}

// datetime-local expects a local wall-clock value. The API receives UTC.
export function localTime(value) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
